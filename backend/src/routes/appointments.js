import express from 'express';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import AuditLog from '../models/AuditLog.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * GET /api/appointments
 * - patient: returns appointments where patientId matches.
 * - doctor: returns appointments where docId matches.
 * - hospital: returns appointments where hospitalId matches.
 */
router.get('/', roleGuard('patient', 'doctor', 'hospital'), async (req, res) => {
  try {
    const { role, id } = req.session.user;

    let query = {};
    if (role === 'patient') query = { patientId: id };
    else if (role === 'doctor') query = { docId: id };
    else if (role === 'hospital') query = { hospitalId: id };

    const appointments = await Appointment.find(query)
      .sort({ scheduledSlot: 1, createdAt: -1 });

    await AuditLog.create({
      action: 'appointment:read',
      actorId: id,
      actorRole: role,
      targetType: 'appointment',
      details: `${role} ${id} read ${appointments.length} appointment(s)`
    });

    return res.json({ appointments });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

/**
 * POST /api/appointments
 * Patient only. Books an appointment with a verified doctor at a verified hospital.
 * Body: { docId, hospitalId, scheduledSlot (ISO date string) }
 */
router.post('/', roleGuard('patient'), async (req, res) => {
  try {
    const { docId, hospitalId, scheduledSlot } = req.body;
    const patientId = req.session.user.id;

    if (!docId || !hospitalId || !scheduledSlot) {
      return res.status(400).json({ error: 'docId, hospitalId, and scheduledSlot are required' });
    }

    const doctor = await Doctor.findOne({ docId, verificationStatus: 'verified' });
    if (!doctor) {
      return res.status(404).json({ error: 'Verified doctor not found' });
    }

    const hospital = await Hospital.findOne({ hospitalId, verificationStatus: 'verified' });
    if (!hospital) {
      return res.status(404).json({ error: 'Verified hospital not found' });
    }

    if (doctor.hospitalId !== hospitalId) {
      return res.status(400).json({ error: 'Doctor is not affiliated with this hospital' });
    }

    const slot = new Date(scheduledSlot);
    if (isNaN(slot.getTime())) {
      return res.status(400).json({ error: 'Invalid scheduledSlot' });
    }

    const appointment = await Appointment.create({
      patientId,
      docId,
      hospitalId,
      scheduledSlot: slot,
      status: 'requested'
    });

    await AuditLog.create({
      action: 'appointment:book',
      actorId: patientId,
      actorRole: 'patient',
      targetType: 'appointment',
      targetId: appointment._id.toString(),
      details: `Patient ${patientId} booked appointment with doctor ${docId} at hospital ${hospitalId}`
    });

    return res.status(201).json({ appointment });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to book appointment' });
  }
});

/**
 * PATCH /api/appointments/:id/status
 * Doctor or Hospital. Confirms, completes, or cancels an appointment.
 * Body: { status: 'confirmed' | 'completed' | 'cancelled' }
 */
router.patch('/:id/status', roleGuard('doctor', 'hospital'), async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const { role, id: actorId } = req.session.user;

    if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Authorization: doctor must match docId; hospital must match hospitalId
    if (role === 'doctor' && appointment.docId !== actorId) {
      return res.status(403).json({ error: 'Doctor not affiliated with this appointment' });
    }
    if (role === 'hospital' && appointment.hospitalId !== actorId) {
      return res.status(403).json({ error: 'Hospital not affiliated with this appointment' });
    }

    appointment.status = status;
    await appointment.save();

    await AuditLog.create({
      action: 'appointment:status_change',
      actorId,
      actorRole: role,
      targetType: 'appointment',
      targetId: id,
      details: `${role} ${actorId} set appointment ${id} status to ${status}`
    });

    return res.json({ appointment });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update appointment' });
  }
});

export default router;
