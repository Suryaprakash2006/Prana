import mongoose from 'mongoose';

/**
 * MedicalRecord model (prototype).
 *
 * Represents a clinical visit/record created by a verified doctor for a patient.
 * Access is gated by AccessConsent — a patient must grant consent to a
 * doctor/hospital before that party can read the record.
 *
 * SECURITY TODO: aadhaar is never stored here; only patientId/doctorId/hospitalId
 * references are used. Never log record contents containing patient identifiers.
 */

const medicationItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, default: '', trim: true },
    frequency: { type: String, default: '', trim: true },
    duration: { type: String, default: '', trim: true }
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      trim: true,
      index: true // 10-digit patientId
    },
    doctorId: {
      type: String,
      required: true,
      trim: true,
      index: true // 8-digit doctorId who created/last edited
    },
    hospitalId: {
      type: String,
      required: true,
      trim: true,
      index: true // 6-digit hospitalId
    },
    visitDate: {
      type: Date,
      required: true,
      default: Date.now
    },
    diagnosis: { type: String, trim: true },
    problems: { type: String, trim: true },
    medications: { type: String, default: '', trim: true }, // legacy fallback
    medicationList: { type: [medicationItemSchema], default: [] },
    testsPerformed: { type: String, trim: true },
    reportSummary: { type: String, trim: true },
    reportUploads: {
      type: [mongoose.Schema.Types.Mixed],
      default: []
    },
    lastEditedAt: {
      type: Date,
      default: Date.now
    },
    isDraft: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  { timestamps: true }
);

// Index for efficient record lookups
medicalRecordSchema.index({ patientId: 1, createdAt: -1 });
medicalRecordSchema.index({ doctorId: 1, createdAt: -1 });
medicalRecordSchema.index({ hospitalId: 1, createdAt: -1 });

export default mongoose.model('MedicalRecord', medicalRecordSchema);