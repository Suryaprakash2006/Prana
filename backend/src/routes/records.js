import express from 'express';
import MedicalRecord from '../models/MedicalRecord.js';
import AccessConsent from '../models/AccessConsent.js';
import AuditLog from '../models/AuditLog.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * Helper: check if a patient has granted active consent to a grantee.
 * Returns true if an un-revoked, non-expired consent exists.
 */
async function hasActiveConsent(patientId, granteeType, granteeId) {
  const consent = await AccessConsent.findOne({
    patientId,
    granteeType,
    granteeId,
    revokedAt: null,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }]
  });
  return !!consent;
}

/**
 * GET /api/records
 * - patient: returns records where patientId matches (their own records).
 * - doctor: returns records where docId matches AND doctor has active consent
 *   from the patient (ownership verified via docId).
 * - hospital: returns records where hospitalId matches AND hospital has active
 *   consent from the patient.
 */
router.get('/', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user;

    let query = {};
    let filterByConsent = false;

    if (role === 'patient') {
      query = { patientId: id };
    } else if (role === 'doctor') {
      // Verified doctor affiliated with a hospital can read records they created
      // for patients who have granted consent.
      const records = await MedicalRecord.find({ docId: id }).sort({ createdAt: -1 });
      const authorized = [];
      for (const r of records) {
        if (await hasActiveConsent(r.patientId, 'doctor', id)) {
          authorized.push(r);
        }
      }
      // Audit log
      await AuditLog.create({
        action: 'record:read',
        actorId: id,
        actorRole: role,
        targetType: 'record',
        details: `Doctor ${id} read ${authorized.length} record(s)`
      });
      return res.json({ records: authorized });
    } else if (role === 'hospital') {
      query = { hospitalId: id };
      filterByConsent = true;
    }

    let records = await MedicalRecord.find(query).sort({ createdAt: -1 });

    if (filterByConsent) {
      const authorized = [];
      for (const r of records) {
        if (await hasActiveConsent(r.patientId, 'hospital', id)) {
          authorized.push(r);
        }
      }
      records = authorized;
    }

    await AuditLog.create({
      action: 'record:read',
      actorId: id,
      actorRole: role,
      targetType: 'record',
      details: `${role} ${id} read ${records.length} record(s)`
    });

    return res.json({ records });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch records' });
  }
});

/**
 * POST /api/records
 * Doctor only. Creates a clinical record for a patient at the doctor's
 * affiliated hospital. Requires doctor to be verified + affiliated.
 * Body: { patientId, diagnosis, notes, vitals, prescriptions, attachments?, tags? }
 */
router.post('/', roleGuard('doctor'), async (req, res) => {
  try {
    const {
      patientId,
      diagnosis,
      notes,
      vitals,
      prescriptions,
      attachments = [],
      tags = []
    } = req.body;

    const doctor = req.session.user;
    const docId = doctor.id;
    const hospitalId = doctor.hospitalId;

    if (!hospitalId) {
      return res.status(400).json({ error: 'Doctor is not affiliated with a hospital' });
    }

    if (doctor.verificationStatus !== 'verified') {
      return res.status(403).json({ error: 'Doctor is not verified; cannot create records' });
    }

    const record = await MedicalRecord.create({
      patientId,
      docId,
      hospitalId,
      diagnosis,
      notes,
      vitals,
      prescriptions,
      attachments,
      tags
    });

    await AuditLog.create({
      action: 'record:create',
      actorId: docId,
      actorRole: 'doctor',
      targetType: 'record',
      targetId: record._id.toString(),
      details: `Doctor ${docId} created record for patient ${patientId}`
    });

    return res.status(201).json({ record });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create record' });
  }
});

export default router;
