import mongoose from 'mongoose';

/**
 * AccessConsent model (prototype).
 *
 * Represents a patient's consent for a doctor or hospital to access their
 * medical records. Status lifecycle:
 *   pending  → approved (patient approves, expiresAt = now + 24h)
 *   approved → expired (auto, after expiresAt) | revoked (patient revokes)
 *
 * SECURITY TODO: aadhaar is never stored here; only patientId/doctorId/hospitalId
 * references are used. Never log consent payloads containing patient identifiers.
 */
const accessConsentSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      trim: true,
      index: true // 10-digit patientId
    },
    doctorId: {
      type: String,
      trim: true,
      index: true // 8-digit doctorId, nullable for hospital-only consents
    },
    hospitalId: {
      type: String,
      trim: true,
      index: true // 6-digit hospitalId
    },
    method: {
      type: String,
      enum: ['qr', 'patient_id'],
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'expired', 'revoked'],
      default: 'pending',
      index: true
    },
    expiresAt: {
      type: Date,
      trim: true // ISO date, set when status becomes 'approved' (now + 24h)
    },
    revokedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Index for efficient consent lookups
accessConsentSchema.index({ patientId: 1, status: 1 });
accessConsentSchema.index({ doctorId: 1, status: 1 });
accessConsentSchema.index({ hospitalId: 1, status: 1 });

export default mongoose.model('AccessConsent', accessConsentSchema);
