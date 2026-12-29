import express from 'express';
import AccessAuditLog from '../models/AccessAuditLog.js';
import MedicalRecord from '../models/MedicalRecord.js';
import AccessConsent from '../models/AccessConsent.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

async function enrichAuditLogs(logs) {
  const list = logs.map((l) =>
    typeof l.toObject === 'function' ? l.toObject() : { ...l }
  );

  const patientIds = new Set();
  const doctorIds = new Set();
  const hospitalIds = new Set();

  for (const log of list) {
    if (log.actorType === 'patient' && log.actorId) patientIds.add(log.actorId);
    if (log.actorType === 'doctor' && log.actorId) doctorIds.add(log.actorId);
    if (log.actorType === 'hospital' && log.actorId) hospitalIds.add(log.actorId);
    if (
      (log.action === 'emergency:read' || log.action === 'emergency:update') &&
      log.targetId
    ) {
      patientIds.add(log.targetId);
    }
  }

  const [patients, doctors, hospitals] = await Promise.all([
    patientIds.size
      ? Patient.find({ patientId: { $in: [...patientIds] } })
          .select('patientId name')
          .lean()
      : [],
    doctorIds.size
      ? Doctor.find({ docId: { $in: [...doctorIds] } })
          .select('docId name hospitalId')
          .lean()
      : [],
    hospitalIds.size
      ? Hospital.find({ hospitalId: { $in: [...hospitalIds] } })
          .select('hospitalId hospitalName')
          .lean()
      : []
  ]);

  const docHospitalIds = new Set(doctors.map((d) => d.hospitalId).filter(Boolean));
  const extraHospitals = docHospitalIds.size
    ? await Hospital.find({ hospitalId: { $in: [...docHospitalIds] } })
        .select('hospitalId hospitalName')
        .lean()
    : [];

  const patientMap = new Map(patients.map((p) => [p.patientId, p.name]));
  const doctorMap = new Map(doctors.map((d) => [d.docId, d]));
  const hospitalMap = new Map(
    [...hospitals, ...extraHospitals].map((h) => [h.hospitalId, h.hospitalName])
  );

  return list.map((log) => {
    let actorName = '';
    let hospitalName = '';

    if (log.actorType === 'patient') {
      actorName = patientMap.get(log.actorId) || '';
    } else if (log.actorType === 'doctor') {
      const doc = doctorMap.get(log.actorId);
      actorName = doc?.name || '';
      if (doc?.hospitalId) {
        hospitalName = hospitalMap.get(doc.hospitalId) || '';
      }
    } else if (log.actorType === 'hospital') {
      hospitalName = hospitalMap.get(log.actorId) || '';
      actorName = hospitalName;
    }

    const actorLabel = actorName
      ? `${actorName} (${log.actorId})`
      : `${log.actorType} ${log.actorId}`;

    const targetPatientName =
      log.action === 'emergency:read' || log.action === 'emergency:update'
        ? patientMap.get(log.targetId) || ''
        : '';

    return {
      ...log,
      actorName,
      hospitalName,
      actorLabel,
      targetPatientName
    };
  });
}

/**
 * GET /api/audit
 * Read-only access logs.
 * - patient: logs for their records/consents/emergency summary, or actions they performed
 * - doctor: logs for records they created/edited, or actions they performed
 * - hospital: logs for records at their hospital, or actions they performed
 * - admin: all logs
 */
router.get('/', roleGuard('patient', 'doctor', 'hospital', 'admin'), async (req, res) => {
  try {
    const { role, id } = req.session.user;

    let query = {};
    if (role === 'admin') {
      query = {};
    } else if (role === 'patient') {
      const patientRecords = await MedicalRecord.find({ patientId: id }).select('_id');
      const patientConsents = await AccessConsent.find({ patientId: id }).select('_id');
      const recordIds = patientRecords.map((r) => r._id.toString());
      const consentIds = patientConsents.map((c) => c._id.toString());
      query = {
        $or: [
          { actorId: id, actorType: 'patient' },
          { targetType: 'record', targetId: { $in: recordIds } },
          { targetType: 'consent', targetId: { $in: consentIds } },
          { action: { $in: ['emergency:read', 'emergency:update'] }, targetId: id }
        ]
      };
    } else if (role === 'doctor') {
      const doctorRecords = await MedicalRecord.find({ doctorId: id }).select('_id');
      const recordIds = doctorRecords.map((r) => r._id.toString());
      query = {
        $or: [
          { actorId: id, actorType: 'doctor' },
          { targetType: 'record', targetId: { $in: recordIds } }
        ]
      };
    } else if (role === 'hospital') {
      const hospitalRecords = await MedicalRecord.find({ hospitalId: id }).select('_id');
      const recordIds = hospitalRecords.map((r) => r._id.toString());
      query = {
        $or: [
          { actorId: id, actorType: 'hospital' },
          { targetType: 'record', targetId: { $in: recordIds } }
        ]
      };
    }

    const logs = await AccessAuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(100);

    const enrichedLogs = await enrichAuditLogs(logs);
    return res.json({ logs: enrichedLogs });
  } catch (err) {
    console.error('[audit GET]', err);
    return res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

export default router;
