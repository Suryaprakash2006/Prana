import express from 'express';
import Patient from '../models/Patient.js';
import AccessConsent from '../models/AccessConsent.js';
import AccessAuditLog from '../models/AccessAuditLog.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

const EMPTY_SUMMARY = {
  bloodGroup: '',
  allergies: '',
  chronicConditions: '',
  emergencyContact: ''
};

async function canReadEmergencySummary(sessionUser, patientId) {
  const { role, id, hospitalId } = sessionUser || {};
  if (role === 'patient') return id === patientId;

  const now = new Date();
  const consentQuery = {
    patientId,
    status: 'approved',
    revokedAt: null,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
  };

  if (role === 'doctor') {
    consentQuery.doctorId = id;
  } else if (role === 'hospital') {
    consentQuery.hospitalId = hospitalId || id;
  } else {
    return false;
  }

  const consent = await AccessConsent.findOne(consentQuery).lean();
  return !!consent;
}

router.get('/:patientId/emergency-summary', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const allowed = await canReadEmergencySummary(req.session.user, patientId);
    if (!allowed) {
      return res.status(403).json({ error: 'No active consent to view emergency summary' });
    }

    const patient = await Patient.findOne({ patientId })
      .select('patientId emergencySummary')
      .lean();

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const { role, id } = req.session.user;
    try {
      await AccessAuditLog.create({
        action: 'emergency:read',
        actorId: id,
        actorType: role,
        targetType: 'record',
        targetId: patientId,
        details: `${role} ${id} viewed emergency summary for patient ${patientId}`
      });
    } catch (auditErr) {
      console.error('[patients emergency-summary audit]', auditErr);
    }

    return res.json({
      emergencySummary: { ...EMPTY_SUMMARY, ...(patient.emergencySummary || {}) }
    });
  } catch (err) {
    console.error('[patients emergency-summary GET]', err);
    return res.status(500).json({ error: 'Failed to load emergency summary' });
  }
});

router.put('/:patientId/emergency-summary', roleGuard('patient'), async (req, res) => {
  try {
    const { patientId } = req.params;
    if (req.session.user?.id !== patientId) {
      return res.status(403).json({ error: 'Patients can only update their own emergency summary' });
    }

    const { bloodGroup = '', allergies = '', chronicConditions = '', emergencyContact = '' } = req.body || {};
    const sanitized = {
      bloodGroup: String(bloodGroup).trim(),
      allergies: String(allergies).trim(),
      chronicConditions: String(chronicConditions).trim(),
      emergencyContact: String(emergencyContact).trim()
    };

    const patient = await Patient.findOneAndUpdate(
      { patientId },
      { $set: { emergencySummary: sanitized } },
      { new: true, runValidators: true }
    ).lean();

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    try {
      await AccessAuditLog.create({
        action: 'emergency:update',
        actorId: patientId,
        actorType: 'patient',
        targetType: 'record',
        targetId: patientId,
        details: `Patient ${patientId} updated emergency summary`
      });
    } catch (auditErr) {
      console.error('[patients emergency-summary audit]', auditErr);
    }

    return res.json({ emergencySummary: patient.emergencySummary });
  } catch (err) {
    console.error('[patients emergency-summary PUT]', err);
    return res.status(500).json({ error: 'Failed to save emergency summary' });
  }
});

export default router;
