import mongoose from 'mongoose';

/**
 * Appointment model.
 *
 * patientId, docId, hospitalId reference the respective account IDs.
 * scheduledSlot is a date/time. status lifecycle:
 *   requested -> confirmed | cancelled
 *   confirmed -> completed | cancelled
 */
const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    docId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    hospitalId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    scheduledSlot: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ['requested', 'confirmed', 'completed', 'cancelled'],
      default: 'requested',
      index: true
    }
  },
  { timestamps: true }
);

appointmentSchema.index({ patientId: 1, status: 1 });
appointmentSchema.index({ docId: 1, status: 1 });
appointmentSchema.index({ hospitalId: 1, status: 1 });

export default mongoose.model('Appointment', appointmentSchema);
