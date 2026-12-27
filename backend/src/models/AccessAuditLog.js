import mongoose from 'mongoose';

/**
 * AccessAuditLog model (prototype).
 *
 * Immutable-style append-only trail of who viewed/created/edited records and
 * via what method (QR vs. patient_id). Intended to be append-only
 * (no updates, no deletes) for accountability.
 */
const accessAuditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      index: true // e.g. 'record:view', 'record:create', 'record:edit', 'consent:grant', 'consent:revoke'
    },
    actorId: {
      type: String,
      required: true,
      trim: true,
      index: true // patientId/doctorId/hospitalId of the actor
    },
    actorType: {
      type: String,
      enum: ['patient', 'doctor', 'hospital'],
      required: true
    },
    targetType: {
      type: String,
      enum: ['record', 'consent'],
      required: true
    },
    targetId: {
      type: String,
      trim: true,
      index: true // recordId or consentId
    },
    method: {
      type: String,
      enum: ['qr', 'patient_id'],
      trim: true // how access was gained (for consent-related actions)
    },
    details: { type: String, trim: true }
  },
  { timestamps: true }
);

// Index for efficient audit lookups
accessAuditLogSchema.index({ actorId: 1, createdAt: -1 });
accessAuditLogSchema.index({ targetType: 1, targetId: 1 });
accessAuditLogSchema.index({ action: 1, createdAt: -1 });

/** Append-only: disable updates and removals via Middleware. */
accessAuditLogSchema.pre('findOneAndUpdate', function (next) {
  next(new Error('AccessAuditLog is append-only; updates are not permitted'));
});
accessAuditLogSchema.pre('findOneAndDelete', function (next) {
  next(new Error('AccessAuditLog is append-only; deletions are not permitted'));
});

export default mongoose.model('AccessAuditLog', accessAuditLogSchema);
