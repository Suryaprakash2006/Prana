import bcrypt from 'bcryptjs';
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
      hospitalId: user.hospitalId,
      verificationStatus: user.verificationStatus
    };
  }
  if (role === 'doctor') {
    return {
      role,
      id,
      docId: user.docId || id,
      hospitalId: user.hospitalId || null,
      verificationStatus: user.verificationStatus || 'pending',
      name: user.name,
      email: user.email
    };
  }
  if (role === 'patient') {
    return {
      role,
      id,
      patientId: user.patientId || id,
      name: user.name,
      email: user.email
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

/** GET /api/auth/me */
export async function me(req, res) {
  try {
    const sessionUser = req.session?.user;
    if (!sessionUser?.role || !sessionUser?.id) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { role, id } = sessionUser;

    if (role === 'patient') {
      const doc = await Patient.findOne({ patientId: id });
      if (!doc) return res.status(404).json({ error: 'Patient not found' });
      return res.json({ user: { ...doc.toPublicJSON(), role: 'patient' } });
    }

    if (role === 'doctor') {
      const doc = await Doctor.findOne({ docId: id });
      if (!doc) return res.status(404).json({ error: 'Doctor not found' });
      return res.json({ user: { ...doc.toPublicJSON(), role: 'doctor' } });
    }

    if (role === 'hospital') {
      const doc = await Hospital.findOne({ hospitalId: id });
      if (!doc) return res.status(404).json({ error: 'Hospital not found' });
      return res.json({ user: { ...doc.toPublicJSON(), role: 'hospital' } });
    }

    return res.json({ user: sessionUser });
  } catch (err) {
    console.error('[auth me]', err);
    return res.status(500).json({ error: 'Failed to load current user' });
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

export async function updateProfile(req, res) {
  try {
    const { role, id } = req.session.user || {};
    if (!role || !id) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (role === 'patient') {
      const { name, phone, email, address, dob, gender } = req.body || {};
      const update = {};
      if (name !== undefined) update.name = String(name).trim();
      if (phone !== undefined) update.phone = String(phone).trim();
      if (email !== undefined) update.email = String(email).trim().toLowerCase();
      if (address !== undefined) update.address = String(address).trim();
      if (dob !== undefined) update.dob = dob ? new Date(dob) : null;
      if (gender !== undefined) update.gender = String(gender).trim();

      const doc = await Patient.findOneAndUpdate(
        { patientId: id },
        { $set: update },
        { new: true, runValidators: true }
      );
      if (!doc) return res.status(404).json({ error: 'Patient not found' });

      const user = doc.toPublicJSON();
      req.session.user = { ...req.session.user, ...user, role: 'patient', id };
      return res.json({ user: { ...user, role: 'patient' } });
    }

    if (role === 'doctor') {
      const { name, phone, email, studyBackground, specialization, dob, gender, address } = req.body || {};
      const update = {};
      if (name !== undefined) update.name = String(name).trim();
      if (phone !== undefined) update.phone = String(phone).trim();
      if (email !== undefined) update.email = String(email).trim().toLowerCase();
      if (studyBackground !== undefined) update.studyBackground = String(studyBackground).trim();
      if (specialization !== undefined) update.specialization = String(specialization).trim();
      if (dob !== undefined) update.dob = dob ? new Date(dob) : null;
      if (gender !== undefined) update.gender = String(gender).trim();
      if (address !== undefined) update.address = String(address).trim();

      const doc = await Doctor.findOneAndUpdate(
        { docId: id },
        { $set: update },
        { new: true, runValidators: true }
      );
      if (!doc) return res.status(404).json({ error: 'Doctor not found' });

      const user = doc.toPublicJSON();
      req.session.user = { ...req.session.user, ...user, role: 'doctor', id };
      return res.json({ user: { ...user, role: 'doctor' } });
    }

    if (role === 'hospital') {
      const { hospitalName, ceaRegistrationNumber, location, contact } = req.body || {};
      const update = {};
      if (hospitalName !== undefined) update.hospitalName = String(hospitalName).trim();
      if (ceaRegistrationNumber !== undefined) {
        update.ceaRegistrationNumber = String(ceaRegistrationNumber).trim();
      }
      if (location && typeof location === 'object') {
        if (location.address !== undefined) update['location.address'] = String(location.address).trim();
        if (location.city !== undefined) update['location.city'] = String(location.city).trim();
        if (location.state !== undefined) update['location.state'] = String(location.state).trim();
        if (location.pincode !== undefined) update['location.pincode'] = String(location.pincode).trim();
      }
      if (contact && typeof contact === 'object') {
        if (contact.phone !== undefined) update['contact.phone'] = String(contact.phone).trim();
        if (contact.email !== undefined) update['contact.email'] = String(contact.email).trim().toLowerCase();
      }

      const doc = await Hospital.findOneAndUpdate(
        { hospitalId: id },
        { $set: update },
        { new: true, runValidators: true }
      );
      if (!doc) return res.status(404).json({ error: 'Hospital not found' });

      const user = doc.toPublicJSON();
      req.session.user = { ...req.session.user, ...user, id };
      return res.json({ user });
    }

    return res.status(403).json({ error: 'Role not supported for profile updates' });
  } catch (err) {
    console.error('[auth updateProfile]', err);
    return res.status(500).json({ error: 'Failed to update profile details' });
  }
}

export async function updatePassword(req, res) {
  try {
    const { role, id } = req.session.user || {};
    if (!role || !id) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    let model = null;
    let filter = null;
    if (role === 'patient') {
      model = Patient;
      filter = { patientId: id };
    } else if (role === 'doctor') {
      model = Doctor;
      filter = { docId: id };
    } else if (role === 'hospital') {
      model = Hospital;
      filter = { hospitalId: id };
    } else {
      return res.status(403).json({ error: 'Role not supported for password updates' });
    }

    const account = await model.findOne(filter);
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }

    const valid = await bcrypt.compare(String(currentPassword), account.passwordHash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    account.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await account.save();

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('[auth updatePassword]', err);
    return res.status(500).json({ error: 'Failed to update password' });
  }
}
