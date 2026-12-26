import express from 'express';
import AccessConsent from '../models/AccessConsent.js';
import AuditLog from '../models/AuditLog.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

/**
 * GET /api/consents
 * Patient only. Returns all consents granted by this patient.
 */
router.get('/', roleGuard('patient'), async (req, res) => {
  try {
    const patientId = req.session.user.id;
    const consents = await AccessConsent.find({ patientId })
      .sort({ createdAt: -1 });

    await AuditLog.create({
      action: 'consent:read',
      actorId: patientId,
      actorRole: 'patient',
      targetType: 'consent',
      details: `Patient ${patientId} read ${consents.length} consent(s)`
    });

    return res.json({ consents });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch consents' });
  }
});

/**
 * POST /api/consents
 * Patient only. Grants a doctor or hospital access to the patient's records.
 * Body: { granteeType ('doctor'|'hospital'), granteeId, scope?, expiresAt? }
 */
router.post('/', roleGuard('patient'), async (req, res) => {
  try {
    const { granteeType, granteeId, scope = 'read', expiresAt } = req.body;
    const patientId = req.session.user.id;

    if (!granteeType || !granteeId) {
      return res.status(400).json({ error: 'granteeType and granteeId are required' });
    }
    if (!['doctor', 'hospital'].includes(granteeType)) {
      return res.status(400).json({ error: "granteeType must be 'doctor' or 'hospital'" });
    }

    const consent = await AccessConsent.create({
      patientId,
      granteeType,
      granteeId,
      scope,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      revokedAt: null
    });

    await AuditLog.create({
      action: 'consent:grant',
      actorId: patientId,
      actorRole: 'patient',
      targetType: 'consent',
      targetId: consent._id.toString(),
      details: `Patient ${patientId} granted ${granteeType} ${granteeId} access (scope: ${scope})`
    });

    return res.status(201).json({ consent });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create consent' });
  }
});

/**
 * PATCH /api/consents/:id/revoke
 * Patient only. Revokes a previously granted consent.
 */
router.patch('/:id/revoke', roleGuard('patient'), async (req, res) => {
  try {
    const { id } = req.params;
    const patientId = req.session.user.id;

    const consent = await AccessConsent.findOne({ _id: id, patientId });
    if (!consent) {
      return res.status(404).json({ error: 'Consent not found' });
    }

    consent.revokedAt = new Date();
    await consent.save();

    await AuditLog.create({
      action: 'consent:revoke',
      actorId: patientId,
      actorRole: 'patient',
      targetType: 'consent',
      targetId: id,
      details: `Patient ${patientId} revoked consent ${id}`
    });

    return res.json({ consent });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to revoke consent' });
  }
});

export default router;
