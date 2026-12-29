import express from 'express';
import {
  registerPatient,
  registerDoctor,
  registerHospital,
  loginPatient,
  loginDoctor,
  loginHospital,
  loginAdmin,
  logout,
  me,
  updateProfile,
  updatePassword
} from '../controllers/authController.js';
import { roleGuard } from '../middleware/role.js';

const router = express.Router();

// Registration
router.post('/register/patient', registerPatient);
router.post('/register/doctor', registerDoctor);
router.post('/register/hospital', registerHospital);

// Login
router.post('/login/patient', loginPatient);
router.post('/login/doctor', loginDoctor);
router.post('/login/hospital', loginHospital);
router.post('/login/admin', loginAdmin);

// Session
router.post('/logout', logout);
router.get('/me', me);

// Account settings (no forgot-password flow)
router.patch('/profile', roleGuard('patient', 'doctor', 'hospital'), updateProfile);
router.patch('/password', roleGuard('patient', 'doctor', 'hospital'), updatePassword);

export default router;
