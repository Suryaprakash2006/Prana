import express from 'express';
import MedicalRecord from '../models/MedicalRecord.js';
import AccessConsent from '../models/AccessConsent.js';
import AccessAuditLog from '../models/AccessAuditLog.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import Patient from '../models/Patient.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

function normalizeMedicationList(medicationList) {
  if (!Array.isArray(medicationList)) return [];
  return medicationList
    .filter((item) => item && typeof item.name === 'string' && item.name.trim())
    .map((item) => ({
      name: item.name.trim(),
      dosage: (item.dosage || '').trim(),
      frequency: (item.frequency || '').trim(),
      duration: (item.duration || '').trim()
    }));
}

async function attachDisplayNames(records) {
  const list = records.map((r) =>
    typeof r.toObject === 'function' ? r.toObject() : { ...r }
  );

  const doctorIds = [...new Set(list.map((r) => r.doctorId).filter(Boolean))];
  const hospitalIds = [...new Set(list.map((r) => r.hospitalId).filter(Boolean))];
  const patientIds = [...new Set(list.map((r) => r.patientId).filter(Boolean))];

  const [doctors, hospitals, patients] = await Promise.all([
    doctorIds.length
      ? Doctor.find({ docId: { $in: doctorIds } }).select('docId name').lean()
      : [],
    hospitalIds.length
      ? Hospital.find({ hospitalId: { $in: hospitalIds } })
          .select('hospitalId hospitalName')
          .lean()
      : [],
    patientIds.length
      ? Patient.find({ patientId: { $in: patientIds } }).select('patientId name').lean()
      : []
  ]);

  const docMap = new Map(doctors.map((d) => [d.docId, d.name]));
  const hospMap = new Map(hospitals.map((h) => [h.hospitalId, h.hospitalName]));
  const patientMap = new Map(patients.map((p) => [p.patientId, p.name]));

  return list.map((r) => ({
    ...r,
    patientName: patientMap.get(r.patientId) || '',
    doctorName: docMap.get(r.doctorId) || '',
    hospitalName: hospMap.get(r.hospitalId) || ''
  }));
}


router.get('/', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user || {};
    const now = new Date();

    let query = {};
    if (role === 'patient') {
      query = { patientId: id };
    } else if (role === 'doctor') {
      const activeConsents = await AccessConsent.find({
        doctorId: id,
        status: 'approved',
        revokedAt: null,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
      }).select('patientId');
      const consentedPatientIds = activeConsents.map((c) => c.patientId);
      query = { patientId: { $in: consentedPatientIds } };
    } else if (role === 'hospital') {
      const activeConsents = await AccessConsent.find({
        hospitalId: id,
        status: 'approved',
        revokedAt: null,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
      }).select('patientId');
      const consentedPatientIds = activeConsents.map((c) => c.patientId);
      query = { hospitalId: id, patientId: { $in: consentedPatientIds } };
    }

    const records = await MedicalRecord.find(query).sort({ createdAt: -1 });
    const enrichedRecords = await attachDisplayNames(records);

    await AccessAuditLog.create({
      action: 'record:read',
      actorId: id,
      actorType: role,
      targetType: 'record',
      details: `${role} ${id} read ${enrichedRecords.length} record(s)`
    });

    return res.json({ records: enrichedRecords });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch records' });
  }
});

router.get('/:id', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user || {};
    const { id: recordId } = req.params;
    const now = new Date();

    const record = await MedicalRecord.findById(recordId);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    let authorized = false;
    if (role === 'patient') {
      authorized = record.patientId === id;
    } else if (role === 'doctor') {
      const consent = await AccessConsent.findOne({
        patientId: record.patientId,
        doctorId: id,
        status: 'approved',
        revokedAt: null,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
      });
      authorized = !!consent;
    } else if (role === 'hospital') {
      const consent = await AccessConsent.findOne({
        patientId: record.patientId,
        hospitalId: id,
        status: 'approved',
        revokedAt: null,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
      });
      authorized = !!consent;
    }

    if (!authorized) {
      return res.status(403).json({ error: 'No active consent to view this record' });
    }

    const [enrichedRecord] = await attachDisplayNames([record]);

    await AccessAuditLog.create({
      action: 'record:view',
      actorId: id,
      actorType: role,
      targetType: 'record',
      targetId: recordId,
      details: `${role} ${id} viewed record ${recordId}`
    });

    return res.json({ record: enrichedRecord });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch record' });
  }
});

router.post('/', roleGuard('doctor'), async (req, res) => {
  try {
    const {
      patientId,
      diagnosis,
      problems,
      medications = '',
      medicationList = [],
      testsPerformed,
      reportSummary,
      reportUploads = [],
      isDraft = false
    } = req.body;

    const doctor = req.session.user;
    const doctorId = doctor.id;
    const hospitalId = doctor.hospitalId;

    if (!hospitalId) {
      return res.status(400).json({ error: 'Doctor is not affiliated with a hospital' });
    }
    if (doctor.verificationStatus !== 'verified') {
      return res.status(403).json({ error: 'Doctor is not verified; cannot create records' });
    }

    const now = new Date();
    const consent = await AccessConsent.findOne({
      patientId,
      doctorId,
      status: 'approved',
      revokedAt: null,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
    });
    if (!consent) {
      return res.status(403).json({ error: 'No active consent from patient to create record' });
    }

    const normalizedMeds = normalizeMedicationList(medicationList);

    const record = await MedicalRecord.create({
      patientId,
      doctorId,
      hospitalId,
      diagnosis,
      problems,
      medications,
      medicationList: normalizedMeds,
      testsPerformed,
      reportSummary,
      reportUploads,
      isDraft,
      lastEditedAt: new Date()
    });

    await AccessAuditLog.create({
      action: 'record:create',
      actorId: doctorId,
      actorType: 'doctor',
      targetType: 'record',
      targetId: record._id.toString(),
      details: `Doctor ${doctorId} created ${isDraft ? 'draft ' : ''}record for patient ${patientId}`
    });

    const [enrichedRecord] = await attachDisplayNames([record]);
    return res.status(201).json({ record: enrichedRecord });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create record' });
  }
});

router.patch('/:id', roleGuard('doctor'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      diagnosis,
      problems,
      medications,
      medicationList,
      testsPerformed,
      reportSummary,
      reportUploads,
      isDraft
    } = req.body;

    const doctor = req.session.user;
    const doctorId = doctor.id;
    const now = new Date();

    const record = await MedicalRecord.findById(id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    if (record.doctorId !== doctorId) {
      return res.status(403).json({ error: 'Doctor is not the creator of this record' });
    }

    const consent = await AccessConsent.findOne({
      patientId: record.patientId,
      doctorId,
      status: 'approved',
      revokedAt: null,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
    });
    if (!consent) {
      return res.status(403).json({ error: 'No active consent to update this record' });
    }

    const updateData = {
      lastEditedAt: new Date()
    };
    if (diagnosis !== undefined) updateData.diagnosis = diagnosis;
    if (problems !== undefined) updateData.problems = problems;
    if (medications !== undefined) updateData.medications = medications;
    if (medicationList !== undefined) {
      updateData.medicationList = normalizeMedicationList(medicationList);
    }
    if (testsPerformed !== undefined) updateData.testsPerformed = testsPerformed;
    if (reportSummary !== undefined) updateData.reportSummary = reportSummary;
    if (reportUploads !== undefined) updateData.reportUploads = reportUploads;
    if (isDraft !== undefined) updateData.isDraft = isDraft;

    const updated = await MedicalRecord.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    });

    await AccessAuditLog.create({
      action: 'record:edit',
      actorId: doctorId,
      actorType: 'doctor',
      targetType: 'record',
      targetId: id,
      details: `Doctor ${doctorId} ${isDraft ? 'saved draft ' : ''}edited record ${id}`
    });

    const [enrichedRecord] = await attachDisplayNames([updated]);
    return res.json({ record: enrichedRecord });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update record' });
  }
});

export default router;
