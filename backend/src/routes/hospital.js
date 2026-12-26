import express from 'express';
import Hospital from '../models/Hospital.js';
import Doctor from '../models/Doctor.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * GET /api/hospitals
 * Admin: list all hospitals (any verification status).
 */
router.get('/', roleGuard('admin'), async (req, res) => {
  try {
    const hospitals = await Hospital.find({}).sort({ createdAt: -1 });
    return res.json({ hospitals });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list hospitals' });
  }
});

/**
 * GET /api/hospitals/pending
 * Admin: list hospitals with verificationStatus === 'pending'.
 */
router.get('/pending', roleGuard('admin'), async (req, res) => {
  try {
    const hospitals = await Hospital.find({ verificationStatus: 'pending' }).sort({ createdAt: 1 });
    return res.json({ hospitals });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list pending hospitals' });
  }
});

/**
 * GET /api/hospitals/verified
 * Doctor or Admin: list PRANA-verified hospitals (for application).
 * Must be defined before /:hospitalId to avoid route shadowing.
 */
router.get('/verified', roleGuard('doctor', 'admin'), async (req, res) => {
  try {
    const hospitals = await Hospital.find(
      { verificationStatus: 'verified' },
      'hospitalId hospitalName ceaRegistrationNumber location contact verificationStatus'
    ).sort({ hospitalName: 1 });
    return res.json({ hospitals });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to list verified hospitals' });
  }
});

/**
 * GET /api/hospitals/nearby?lat=&lon=&radiusKm=
 * Returns PRANA-verified hospitals sorted by distance (GeoJSON 2dsphere).
 * Query params: lat, lon (degrees), radiusKm (kilometers).
 * Must be defined before /:hospitalId to avoid route shadowing.
 */
router.get('/nearby', roleGuard('patient', 'doctor', 'hospital', 'admin'), async (req, res) => {
  try {
    const { lat, lon, radiusKm } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ error: 'lat and lon query parameters are required' });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lon);
    const maxDistanceMeters = radiusKm ? parseFloat(radiusKm) * 1000 : 50000; // default 50 km

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({ error: 'lat and lon must be valid numbers' });
    }

    const hospitals = await Hospital.find({
      verificationStatus: 'verified',
      'location.geo': {
        $near: {
          $geometry: { type: 'Point', coordinates: [longitude, latitude] },
          $maxDistance: maxDistanceMeters
        }
      }
    })
      .select('hospitalId hospitalName ceaRegistrationNumber location contact verificationStatus')
      .limit(50);

    // Compute distance for each hospital (in km) using $near ordering already sorts by distance
    const hospitalsWithDistance = hospitals.map((h) => {
      const obj = h.toPublicJSON();
      return obj;
    });

    return res.json({
      hospitals: hospitalsWithDistance,
      count: hospitalsWithDistance.length,
      center: { lat: latitude, lon: longitude },
      radiusKm: maxDistanceMeters / 1000
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to find nearby hospitals' });
  }
});

/**
 * GET /api/hospitals/:hospitalId
 * Admin: hospital detail view.
 */
router.get('/:hospitalId', roleGuard('admin'), async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const hospital = await Hospital.findOne({ hospitalId });
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }
    // Count doctors affiliated with this hospital
    const doctorCount = await Doctor.countDocuments({ hospitalId });
    return res.json({
      hospital: {
        ...hospital.toPublicJSON(),
        doctorCount
      }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch hospital detail' });
  }
});

/**
 * PATCH /api/hospitals/:hospitalId/verify
 * Admin: approve or reject a pending hospital.
 * Body: { verificationStatus: 'verified' | 'rejected' }
 */
router.patch('/:hospitalId/verify', roleGuard('admin'), async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { verificationStatus } = req.body;

    if (!['verified', 'rejected'].includes(verificationStatus)) {
      return res.status(400).json({ error: 'verificationStatus must be "verified" or "rejected"' });
    }

    const hospital = await Hospital.findOne({ hospitalId });
    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    hospital.verificationStatus = verificationStatus;
    await hospital.save();

    return res.json({
      message: `Hospital ${verificationStatus}`,
      hospital: hospital.toPublicJSON()
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update hospital verification' });
  }
});

export default router;
