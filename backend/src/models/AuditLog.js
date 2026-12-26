import mongoose from 'mongoose';

/**
 * AuditLog model — immutable-style append-only trail of read/write events.
 *
 * Records who did what, when, and on which resource. Intended to be
 * append-only (no updates, no deletes) for accountability.
 */
const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true }, // e.g. 'record:read', 'record:create'
    actorId: { type: String, required: true, trim: true },
    actorType: {
      type: String,
      enum: ['patient', 'doctor', 'hospital', 'admin'],
      required: true
    },
    targetType: {
      type: String,
      enum: ['record', 'appointment', 'consent'],
      required: true
    },
    targetId: { type: String, trim: true },
    details: { type: String, trim: true }
  },
  { timestamps: true }
);

auditLogSchema.index({ actorId: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1 });

/** Append-only: disable updates and removals via Middleware. */
auditLogSchema.pre('findOneAndUpdate', function (next) {
  next(new Error('AuditLog is append-only; updates are not permitted'));
});
auditLogSchema.pre('findOneAndDelete', function (next) {
  next(new Error('AuditLog is append-only; deletions are not permitted'));
});

export default mongoose.model('AuditLog', auditLogSchema);
