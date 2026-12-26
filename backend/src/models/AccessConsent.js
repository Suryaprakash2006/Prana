import mongoose from 'mongoose';

/**
 * AccessConsent model.
 *
 * A patient grants a doctor or hospital access to their medical records.
 * fields: patientId, granteeType ('doctor' | 'hospital'), granteeId,
 * scope, expiresAt, revokedAt (nullable).
 */
const accessConsentSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    granteeType: {
      type: String,
      enum: ['doctor', 'hospital'],
      required: true
    },
    granteeId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    scope: { type: String, trim: true, default: 'read' },
    expiresAt: { type: Date },
    revokedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

accessConsentSchema.index({ patientId: 1, granteeType: 1, granteeId: 1 });

export default mongoose.model('AccessConsent', accessConsentSchema);
