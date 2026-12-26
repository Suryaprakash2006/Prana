import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import {
  generatePatientId,
  generateDocId,
  generateHospitalId
} from '../utils/idGen.js';

/** Build a safe session user object (never includes passwordHash or aadhaar). */
function sessionUser(role, user) {
  const idField = { patient: 'patientId', doctor: 'docId', hospital: 'hospitalId', admin: 'id' }[role] || 'id';
  const id = user[idField] || user.id || user._id.toString();

  if (role === 'hospital') {
    return {
      role,
      id,
      name: user.hospitalName || user.name,
      email: user.contact?.email || user.email,
      hospitalId: user.hospitalId
    };
  }
  return {
    role,
    id,
    name: user.name,
    email: user.email
  };
}

export { sessionUser };

/** POST /api/auth/register/patient */
export async function registerPatient(req, res) {
  try {
    const { name, email, phone, aadhaar, password } = req.body;

    const existing = await Patient.findOne({ $or: [{ aadhaar }, { email }] });
    if (existing) {
      return res.status(409).json({
        error: existing.aadhaar === aadhaar ? 'Aadhaar already registered' : 'Email already registered'
      });
    }

    const patientId = await generateUniqueId(Patient, 'patientId');
    const passwordHash = await hashPassword(password);

    const patient = await Patient.create({
      name,
      email,
      phone,
      aadhaar,
      passwordHash,
      patientId
    });

    req.session.user = sessionUser('patient', patient);
    return res.status(201).json({
      message: 'Patient registered',
      user: patient.toPublicJSON()
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Aadhaar or patient ID already registered' });
    }
    return res.status(500).json({ error: 'Registration failed' });
  }
}

/** POST /api/auth/register/doctor */
export async function registerDoctor(req, res) {
  try {
    const {
      name, phone, email, aadhaar, studyBackground, specialization,
      password, hospitalId
    } = req.body;

    const existing = await Doctor.findOne({ $or: [{ aadhaar }, { email }] });
    if (existing) {
      return res.status(409).json({
        error: existing.aadhaar === aadhaar ? 'Aadhaar already registered' : 'Email already registered'
      });
    }

    const docId = await generateUniqueId(Doctor, 'docId');
    const passwordHash = await hashPassword(password);

    const doctor = await Doctor.create({
      name,
      phone,
      email,
      aadhaar,
      studyBackground,
      specialization,
      passwordHash,
      docId,
      hospitalId: hospitalId || null
    });

    req.session.user = sessionUser('doctor', {
      ...doctor.toObject(),
      id: doctor.docId
    });
    return res.status(201).json({
      message: 'Doctor registered',
      user: doctor.toPublicJSON()
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Aadhaar or doctor ID already registered' });
    }
    return res.status(500).json({ error: 'Registration failed' });
  }
}

/** POST /api/auth/register/hospital */
export async function registerHospital(req, res) {
  try {
    const {
      hospitalName, ceaRegistrationNumber, password,
      location, contact
    } = req.body;

    const existing = await Hospital.findOne({ hospitalName });
    if (existing) {
      return res.status(409).json({ error: 'Hospital name already registered' });
    }

    const hospitalId = await generateUniqueId(Hospital, 'hospitalId');
    const passwordHash = await hashPassword(password);

    const hospital = await Hospital.create({
      hospitalName,
      ceaRegistrationNumber,
      passwordHash,
      hospitalId,
      location: location || {},
      contact: contact || {}
    });

    req.session.user = sessionUser('hospital', hospital);
    return res.status(201).json({
      message: 'Hospital registered',
      user: hospital.toPublicJSON()
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Hospital ID already registered' });
    }
    return res.status(500).json({ error: 'Registration failed' });
  }
}

/** POST /api/auth/login/patient */
export async function loginPatient(req, res) {
  try {
    const { identifier, password } = req.body;
    const patient = await Patient.findOne({
      $or: [{ patientId: identifier }, { aadhaar: identifier }]
    });
    if (!patient) {
      return res.status(401).json({ error: 'Invalid patient ID/Aadhaar or password' });
    }
    const ok = await comparePassword(password, patient.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid patient ID/Aadhaar or password' });
    }
    req.session.user = sessionUser('patient', patient);
    return res.json({ message: 'Logged in', user: patient.toPublicJSON() });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed' });
  }
}

/** POST /api/auth/login/doctor */
export async function loginDoctor(req, res) {
  try {
    const { identifier, password } = req.body;
    const doctor = await Doctor.findOne({
      $or: [{ docId: identifier }, { aadhaar: identifier }]
    });
    if (!doctor) {
      return res.status(401).json({ error: 'Invalid doctor ID/Aadhaar or password' });
    }
    const ok = await comparePassword(password, doctor.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid doctor ID/Aadhaar or password' });
    }
    req.session.user = sessionUser('doctor', doctor);
    return res.json({ message: 'Logged in', user: doctor.toPublicJSON() });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed' });
  }
}

/** POST /api/auth/login/hospital */
export async function loginHospital(req, res) {
  try {
    const { hospitalId, password } = req.body;
    const hospital = await Hospital.findOne({ hospitalId });
    if (!hospital) {
      return res.status(401).json({ error: 'Invalid hospital ID or password' });
    }
    const ok = await comparePassword(password, hospital.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid hospital ID or password' });
    }
    req.session.user = sessionUser('hospital', hospital);
    return res.json({ message: 'Logged in', user: hospital.toPublicJSON() });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed' });
  }
}

/** POST /api/auth/login/admin (prototype: 10-digit code from PRANA_ADMIN_CODE) */
export async function loginAdmin(req, res) {
  try {
    const { code } = req.body;
    const expected = process.env.PRANA_ADMIN_CODE;
    if (!expected || code !== expected) {
      return res.status(401).json({ error: 'Invalid admin code' });
    }
    req.session.user = { role: 'admin', id: 'admin', name: 'Administrator', email: 'admin@prana.local' };
    return res.json({ message: 'Admin logged in', user: req.session.user });
  } catch (err) {
    return res.status(500).json({ error: 'Admin login failed' });
  }
}

/** POST /api/auth/logout */
export async function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.clearCookie('connect.sid');
    return res.json({ message: 'Logged out' });
  });
}

/** GET /api/auth/me — re-fetches the latest record from MongoDB so verificationStatus,
 * hospitalId, and role-specific IDs are always current (never a frozen session snapshot).
 * Falls back to the session user if the DB is unavailable.
 */
export async function me(req, res) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  try {
    const { role, id } = req.session.user;
    let fresh;
    switch (role) {
      case 'patient':
        fresh = await Patient.findOne({ patientId: id }).select('-passwordHash -aadhaar');
        break;
      case 'doctor':
        fresh = await Doctor.findOne({ docId: id }).select('-passwordHash -aadhaar');
        break;
      case 'hospital':
        fresh = await Hospital.findOne({ hospitalId: id }).select('-passwordHash');
        break;
      default:
        return res.json({ user: req.session.user });
    }
    if (!fresh) {
      return res.status(401).json({ error: 'User not found' });
    }
    const updated = sessionUser(role, fresh);
    req.session.user = updated;
    return res.json({ user: updated });
  } catch (err) {
    // DB unavailable or query failed — return the session user as fallback
    return res.json({ user: req.session.user });
  }
}

const GENERATORS = {
  patientId: generatePatientId,
  docId: generateDocId,
  hospitalId: generateHospitalId
};

/** Generate a unique numeric ID with a retry loop against the DB. */
async function generateUniqueId(Model, field) {
  const generate = GENERATORS[field];
  if (!generate) throw new Error(`Unknown ID field: ${field}`);
  let attempts = 0;
  while (attempts < 10) {
    const candidate = generate();
    const exists = await Model.findOne({ [field]: candidate });
    if (!exists) return candidate;
    attempts += 1;
  }
  throw new Error(`Could not generate unique ${field}`);
}
