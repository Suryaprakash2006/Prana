import express from 'express';
import MedicalRecord from '../models/MedicalRecord.js';
import AccessConsent from '../models/AccessConsent.js';
import AccessAuditLog from '../models/AccessAuditLog.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * Helper: check if a consent is active (approved and not expired/revoked).
 */
function isActiveConsent(c) {
  if (c.status !== 'approved') return false;
  if (c.revokedAt) return false;
  if (c.expiresAt && new Date(c.expiresAt) <= new Date()) return false;
  return true;
}

/**
 * GET /api/records
 * - patient: returns all records where patientId matches (their own records)
 * - doctor: returns records where they have active consent from the patient
 *   AND the record's doctorId matches (their own records) OR they have consent
 * - hospital: returns records where hospitalId matches AND hospital has active consent
 */
router.get('/', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user;
    const now = new Date();

    let query = {};
    if (role === 'patient') {
      query = { patientId: id };
    } else if (role === 'doctor') {
      // Doctor can see records where they have active consent from the patient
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

    await AccessAuditLog.create({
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
 * GET /api/records/:id
 * Read a specific record. Requires active consent.
 */
router.get('/:id', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user;
    const { id: recordId } = req.params;
    const now = new Date();

    const record = await MedicalRecord.findById(recordId);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Authorization check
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

    await AccessAuditLog.create({
      action: 'record:view',
      actorId: id,
      actorRole: role,
      targetType: 'record',
      targetId: recordId,
      details: `${role} ${id} viewed record ${recordId}`
    });

    return res.json({ record });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch record' });
  }
});

/**
 * POST /api/records
 * Doctor only. Creates a clinical record for a consented patient.
 * Requires doctor to be verified + affiliated with a hospital + active consent from patient.
 * Body: { patientId, diagnosis, problems, medications, testsPerformed, reportSummary, reportUploads?, isDraft? }
 */
router.post('/', roleGuard('doctor'), async (req, res) => {
  try {
    const {
      patientId,
      diagnosis,
      problems,
      medications,
      testsPerformed,
      reportSummary,
      reportUploads = [],
      isDraft = false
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

    // Check active consent from patient
    const now = new Date();
    const consent = await AccessConsent.findOne({
      patientId,
      doctorId: docId,
      status: 'approved',
      revokedAt: null,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
    });
    if (!consent) {
      return res.status(403).json({ error: 'No active consent from patient to create record' });
    }

    const record = await MedicalRecord.create({
      patientId,
      docId,
      hospitalId,
      diagnosis,
      problems,
      medications,
      testsPerformed,
      reportSummary,
      reportUploads,
      isDraft,
      lastEditedAt: new Date()
    });

    await AccessAuditLog.create({
      action: 'record:create',
      actorId: docId,
      actorRole: 'doctor',
      targetType: 'record',
      targetId: record._id.toString(),
      details: `Doctor ${docId} created ${isDraft ? 'draft ' : ''}record for patient ${patientId}`
    });

    return res.status(201).json({ record });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create record' });
  }
});

/**
 * PATCH /api/records/:id
 * Doctor only. Updates a record they created. Requires active consent.
 * Supports draft save (isDraft=true) for partial recovery.
 * Body: { diagnosis?, problems?, medications?, testsPerformed?, reportSummary?, reportUploads?, isDraft? }
 */
router.patch('/:id', roleGuard('doctor'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      diagnosis,
      problems,
      medications,
      testsPerformed,
      reportSummary,
      reportUploads,
      isDraft
    } = req.body;

    const doctor = req.session.user;
    const docId = doctor.id;
    const now = new Date();

    const record = await MedicalRecord.findById(id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Authorization: doctor must be the creator AND have active consent
    if (record.docId !== docId) {
      return res.status(403).json({ error: 'Doctor is not the creator of this record' });
    }

    const consent = await AccessConsent.findOne({
      patientId: record.patientId,
      doctorId: docId,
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
      actorId: docId,
      actorRole: 'doctor',
      targetType: 'record',
      targetId: id,
      details: `Doctor ${docId} ${isDraft ? 'saved draft ' : ''}edited record ${id}`
    });

    return res.json({ record: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update record' });
  }
});

export default router;
