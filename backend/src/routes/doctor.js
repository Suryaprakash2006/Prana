import express from 'express';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * GET /api/doctors/requests
 * Hospital: list pending doctor verification requests for this hospital.
 */
router.get('/requests', roleGuard('hospital'), async (req, res) => {
  try {
    const hospitalId = req.session.user.hospitalId;
    if (!hospitalId) {
      return res.status(400).json({ error: 'Hospital not affiliated with a hospital ID' });
    }

    const requests = await Doctor.find({
      hospitalId,
      verificationStatus: 'pending'
    })
      .select('docId name phone email studyBackground specialization verificationStatus hospitalId')
      .sort({ createdAt: 1 });

    return res.json({ requests });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list doctor requests' });
  }
});

/**
 * PATCH /api/doctors/:docId/verify
 * Hospital: approve or reject a pending doctor request.
 * Body: { verificationStatus: 'verified' | 'rejected' }
 */
router.patch('/:docId/verify', roleGuard('hospital'), async (req, res) => {
  try {
    const { docId } = req.params;
    const { verificationStatus } = req.body;
    const hospitalId = req.session.user.hospitalId;

    if (!hospitalId) {
      return res.status(400).json({ error: 'Hospital not affiliated with a hospital ID' });
    }

    if (!['verified', 'rejected'].includes(verificationStatus)) {
      return res.status(400).json({ error: 'verificationStatus must be "verified" or "rejected"' });
    }

    const doctor = await Doctor.findOne({ docId, hospitalId });
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor request not found for this hospital' });
    }

    if (doctor.verificationStatus !== 'pending') {
      return res.status(400).json({ error: 'Doctor request is not in pending state' });
    }

    doctor.verificationStatus = verificationStatus;
    if (verificationStatus === 'verified') {
      doctor.hospitalId = hospitalId; // Link doctor to this hospital
    } else if (verificationStatus === 'rejected') {
      doctor.hospitalId = null; // Clear membership so doctor can reapply
    }
    await doctor.save();

    return res.json({
      message: `Doctor ${verificationStatus}`,
      doctor: {
        docId: doctor.docId,
        name: doctor.name,
        verificationStatus: doctor.verificationStatus,
        hospitalId: doctor.hospitalId
      }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to verify doctor' });
  }
});

/**
 * GET /api/doctors/list
 * Hospital: list verified doctors affiliated with this hospital.
 */
router.get('/list', roleGuard('hospital'), async (req, res) => {
  try {
    const hospitalId = req.session.user.hospitalId;
    if (!hospitalId) {
      return res.status(400).json({ error: 'Hospital not affiliated with a hospital ID' });
    }

    const doctors = await Doctor.find({
      hospitalId,
      verificationStatus: 'verified'
    })
      .select('docId name phone email studyBackground specialization verificationStatus hospitalId')
      .sort({ name: 1 });

    return res.json({ doctors });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list doctors' });
  }
});

/**
 * DELETE /api/doctors/:docId/revoke
 * Hospital: revoke/remove a verified doctor from this hospital.
 */
router.delete('/:docId/revoke', roleGuard('hospital'), async (req, res) => {
  try {
    const { docId } = req.params;
    const hospitalId = req.session.user.hospitalId;

    if (!hospitalId) {
      return res.status(400).json({ error: 'Hospital not affiliated with a hospital ID' });
    }

    const doctor = await Doctor.findOne({ docId, hospitalId, verificationStatus: 'verified' });
    if (!doctor) {
      return res.status(404).json({ error: 'Verified doctor not found at this hospital' });
    }

    doctor.hospitalId = null;
    doctor.verificationStatus = 'pending';
    await doctor.save();

    return res.json({
      message: 'Doctor revoked from hospital',
      doctor: {
        docId: doctor.docId,
        name: doctor.name,
        verificationStatus: doctor.verificationStatus,
        hospitalId: doctor.hospitalId
      }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to revoke doctor' });
  }
});

/**
 * POST /api/doctors/request-verification
 * Doctor: submit a verification request to a PRANA-verified hospital.
 * Body: { hospitalId }
 */
router.post('/request-verification', roleGuard('doctor'), async (req, res) => {
  try {
    const { hospitalId } = req.body;
    const doctor = await Doctor.findOne({ docId: req.session.user.id });
    if (!doctor) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    // Doctor must not already be affiliated with a hospital
    if (doctor.hospitalId) {
      return res.status(400).json({
        error: `Doctor is already affiliated with hospital ${doctor.hospitalId}. Request revocation first.`
      });
    }

    // Target hospital must exist and be PRANA-verified
    const targetHospital = await Hospital.findOne({ hospitalId, verificationStatus: 'verified' });
    if (!targetHospital) {
      return res.status(404).json({ error: 'Verified hospital not found' });
    }

    doctor.hospitalId = hospitalId;
    doctor.verificationStatus = 'pending';
    await doctor.save();

    return res.json({
      message: 'Verification request submitted',
      doctor: {
        docId: doctor.docId,
        name: doctor.name,
        hospitalId: doctor.hospitalId,
        verificationStatus: doctor.verificationStatus
      }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to submit verification request' });
  }
});

export default router;
