import express from 'express';
import AccessAuditLog from '../models/AccessAuditLog.js';
import MedicalRecord from '../models/MedicalRecord.js';
import AccessConsent from '../models/AccessConsent.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * GET /api/audit
 * Read-only access logs.
 * - patient: logs where target is their record/consent, or actor is them
 * - doctor: logs where actor is them, or target is their record/consent
 * - hospital: logs where actor is them, or target involves their hospitalId
 * - admin: all logs
 */
router.get('/', roleGuard('patient', 'doctor', 'hospital', 'admin'), async (req, res) => {
  try {
    const { role, id } = req.session.user;

    let query = {};
    if (role === 'admin') {
      query = {};
    } else if (role === 'patient') {
      // Patient sees logs for their records/consents or actions they performed
      const patientRecords = await MedicalRecord.find({ patientId: id }).select('_id');
      const patientConsents = await AccessConsent.find({ patientId: id }).select('_id');
      const recordIds = patientRecords.map((r) => r._id.toString());
      const consentIds = patientConsents.map((c) => c._id.toString());
      query = {
        $or: [
          { actorId: id, actorRole: 'patient' },
          { targetType: 'record', targetId: { $in: recordIds } },
          { targetType: 'consent', targetId: { $in: consentIds } }
        ]
      };
    } else if (role === 'doctor') {
      // Doctor sees logs for records they created/edited, or actions they performed
      const doctorRecords = await MedicalRecord.find({ docId: id }).select('_id');
      const recordIds = doctorRecords.map((r) => r._id.toString());
      query = {
        $or: [
          { actorId: id, actorRole: 'doctor' },
          { targetType: 'record', targetId: { $in: recordIds } }
        ]
      };
    } else if (role === 'hospital') {
      // Hospital sees logs for records at their hospital, or actions they performed
      const hospitalRecords = await MedicalRecord.find({ hospitalId: id }).select('_id');
      const recordIds = hospitalRecords.map((r) => r._id.toString());
      query = {
        $or: [
          { actorId: id, actorRole: 'hospital' },
          { targetType: 'record', targetId: { $in: recordIds } }
        ]
      };
    }

    const logs = await AccessAuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(100);

    return res.json({ logs });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

export default router;
