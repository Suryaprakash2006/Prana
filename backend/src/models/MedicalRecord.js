import mongoose from 'mongoose';

/**
 * MedicalRecord model (EHR entries).
 *
 * Represents a clinical record created by a verified doctor for a patient.
 * Fields: patientId, docId, hospitalId, diagnosis, notes, vitals, prescriptions,
 * attachments/tags, timestamps.
 *
 * SECURITY: Access to records is gated by AccessConsent — a patient must grant
 * consent to a doctor/hospital before that party can read the record.
 */
const medicalRecordSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      trim: true,
      index: true // 10-digit patientId
    },
    docId: {
      type: String,
      required: true,
      trim: true,
      index: true // 8-digit doctor ID
    },
    hospitalId: {
      type: String,
      required: true,
      trim: true,
      index: true // 6-digit hospital ID
    },
    diagnosis: { type: String, trim: true },
    notes: { type: String, trim: true },
    vitals: { type: String, trim: true },
    prescriptions: { type: String, trim: true },
    attachments: [{ type: String, trim: true }], // URLs or references
    tags: [{ type: String, trim: true }]
  },
  { timestamps: true }
);

medicalRecordSchema.index({ patientId: 1, docId: 1 });
medicalRecordSchema.index({ patientId: 1, hospitalId: 1 });

export default mongoose.model('MedicalRecord', medicalRecordSchema);
