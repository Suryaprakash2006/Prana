import express from 'express';
import AccessConsent from '../models/AccessConsent.js';
import AccessAuditLog from '../models/AccessAuditLog.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

function isActiveConsent(c) {
  if (c.status !== 'approved') return false;
  if (c.revokedAt) return false;
  if (c.expiresAt && new Date(c.expiresAt) <= new Date()) return false;
  return true;
}

router.get('/', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user || {};

    if (!id) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    let query = {};
    if (role === 'patient') query = { patientId: id };
    else if (role === 'doctor') query = { doctorId: id, status: { $in: ['approved', 'expired', 'revoked'] } };
    else if (role === 'hospital') query = { hospitalId: id, status: { $in: ['approved', 'expired', 'revoked'] } };

    const consents = await AccessConsent.find(query).sort({ createdAt: -1 });

    const now = new Date();
    const consentsWithStatus = consents.map((c) => {
      const obj = c.toObject();
      if (obj.status === 'approved' && obj.expiresAt && new Date(obj.expiresAt) <= now) {
        obj.status = 'expired';
      }
      if (obj.status === 'approved' && obj.revokedAt) {
        obj.status = 'revoked';
      }
      return obj;
    });

    await AccessAuditLog.create({
      action: 'consent:read',
      actorId: id,
      actorType: role,
      targetType: 'consent',
      details: `${role} ${id} read ${consentsWithStatus.length} consent(s)`
    });

    return res.json({ consents: consentsWithStatus });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch consents' });
  }
});

router.post('/', roleGuard('patient', 'doctor'), async (req, res) => {
  try {
    const { role, id } = req.session.user || {};

    if (!id) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const now = new Date();

    if (role === 'patient') {
      const { granteeType, granteeId, method = 'patient_id' } = req.body;

      if (!granteeType || !granteeId) {
        return res.status(400).json({ error: 'granteeType and granteeId are required' });
      }
      if (!['doctor', 'hospital'].includes(granteeType)) {
        return res.status(400).json({ error: "granteeType must be 'doctor' or 'hospital'" });
      }

      if (granteeType === 'doctor') {
        const doctor = await Doctor.findOne({ docId: granteeId });
        if (!doctor) {
          return res.status(404).json({ error: 'Doctor not found' });
        }
      } else {
        const hospital = await Hospital.findOne({ hospitalId: granteeId });
        if (!hospital) {
          return res.status(404).json({ error: 'Hospital not found' });
        }
      }

      const existing = await AccessConsent.findOne({
        patientId: id,
        [granteeType === 'doctor' ? 'doctorId' : 'hospitalId']: granteeId,
        status: 'approved'
      });
      if (existing && isActiveConsent(existing)) {
        return res.status(409).json({ error: 'Active consent already exists for this grantee' });
      }

      const consent = await AccessConsent.create({
        patientId: id,
        [granteeType === 'doctor' ? 'doctorId' : 'hospitalId']: granteeId,
        method,
        status: 'approved',
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000)
      });

      await AccessAuditLog.create({
        action: 'consent:grant',
        actorId: id,
        actorType: 'patient',
        targetType: 'consent',
        targetId: consent._id.toString(),
        method,
        details: `Patient ${id} granted ${granteeType} ${granteeId} access (${method}, 24h)`
      });

      return res.status(201).json({ consent });
    } else if (role === 'doctor') {
      const { patientId, method = 'patient_id' } = req.body;

      if (!patientId) {
        return res.status(400).json({ error: 'patientId is required' });
      }

      const doctor = await Doctor.findOne({ docId: id });
      if (!doctor) {
        return res.status(404).json({ error: 'Doctor not found' });
      }
      if (!doctor.hospitalId) {
        return res.status(400).json({ error: 'Doctor not affiliated with a hospital' });
      }

      const patient = await Patient.findOne({ patientId });
      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      const existingPending = await AccessConsent.findOne({
        patientId,
        doctorId: id,
        status: 'pending'
      });
      if (existingPending) {
        return res.status(409).json({ error: 'Consent request already pending for this patient' });
      }

      const existingActive = await AccessConsent.findOne({
        patientId,
        doctorId: id,
        status: 'approved',
        revokedAt: null,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
      });
      if (existingActive) {
        return res.status(409).json({ error: 'Active consent already exists for this patient' });
      }

      const consent = await AccessConsent.create({
        patientId,
        doctorId: id,
        hospitalId: doctor.hospitalId,
        method,
        status: 'pending'
      });

      await AccessAuditLog.create({
        action: 'consent:request',
        actorId: id,
        actorType: 'doctor',
        targetType: 'consent',
        targetId: consent._id.toString(),
        method,
        details: `Doctor ${id} requested consent from patient ${patientId} via ${method}`
      });

      return res.status(201).json({ consent });
    }
  } catch (err) {
    return res.status(500).json({ error: 'Failed to process consent' });
  }
});

router.patch('/:id/approve', roleGuard('patient'), async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.session.user?.id;

    if (!patientId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const consent = await AccessConsent.findOne({
      _id: id,
      patientId,
      status: 'pending'
    });
    if (!consent) {
      return res.status(404).json({ error: 'Pending consent request not found' });
    }

    const now = new Date();
    consent.status = 'approved';
    consent.expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    await consent.save();

    await AccessAuditLog.create({
      action: 'consent:approve',
      actorId: patientId,
      actorType: 'patient',
      targetType: 'consent',
      targetId: id,
      method: consent.method,
      details: `Patient ${patientId} approved consent ${id} (24h expiry)`
    });

    return res.json({ consent });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to approve consent' });
  }
});

router.patch('/:id/revoke', roleGuard('patient'), async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.session.user?.id;

    if (!patientId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const consent = await AccessConsent.findOne({
      _id: id,
      patientId,
      status: 'approved',
      revokedAt: null
    });
    if (!consent) {
      return res.status(404).json({ error: 'Active consent not found' });
    }

    consent.revokedAt = new Date();
    consent.status = 'revoked';
    await consent.save();

    await AccessAuditLog.create({
      action: 'consent:revoke',
      actorId: patientId,
      actorType: 'patient',
      targetType: 'consent',
      targetId: id,
      method: consent.method,
      details: `Patient ${patientId} revoked consent ${id}`
    });

    return res.json({ consent });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to revoke consent' });
  }
});

export default router;
