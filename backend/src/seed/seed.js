import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import AccessConsent from '../models/AccessConsent.js';
import MedicalRecord from '../models/MedicalRecord.js';
import AccessAuditLog from '../models/AccessAuditLog.js';
import { hashPassword } from '../utils/password.js';

/**
 * PRANA Stage 3 seeder.
 *
 * IMPORTANT: EVERY seeded account uses the exact password `password@123`.
 * No other password may appear in seed scripts, fixtures, or docs.
 */
const SEED_PASSWORD = 'password@123';

const patients = [
  { name: 'Ramesh Sharma', email: 'ramesh@example.com', phone: '9876543210', aadhaar: '111111111111' },
  { name: 'Sita Devi', email: 'sita@example.com', phone: '9876543211', aadhaar: '222222222222' },
  { name: 'Arjun Patel', email: 'arjun@example.com', phone: '9876543212', aadhaar: '333333333333' }
];

const doctors = [
  {
    name: 'Dr. Anita Rao',
    phone: '9123456701',
    email: 'anita.rao@example.com',
    aadhaar: '444444444444',
    studyBackground: 'MBBS, MD (General Medicine), AIIMS Delhi',
    specialization: 'General Medicine',
    hospitalId: null,
    verificationStatus: 'verified'
  },
  {
    name: 'Dr. Vikram Singh',
    phone: '9123456702',
    email: 'vikram.singh@example.com',
    aadhaar: '555555555555',
    studyBackground: 'MBBS, MS (Orthopedics), CMC Vellore',
    specialization: 'Orthopedics',
    hospitalId: null,
    verificationStatus: 'pending'
  },
  {
    name: 'Dr. Kavya Nair',
    phone: '9123456703',
    email: 'kavya.nair@example.com',
    aadhaar: '666666666666',
    studyBackground: 'MBBS, DNB (Pediatrics), Christian Medical College',
    specialization: 'Pediatrics',
    hospitalId: null,
    verificationStatus: 'rejected'
  },
  {
    name: 'Dr. Suresh Reddy',
    phone: '9123456704',
    email: 'suresh.reddy@example.com',
    aadhaar: '777777777777',
    studyBackground: 'MBBS, MD (Cardiology), Apollo Hospitals',
    specialization: 'Cardiology',
    hospitalId: null,
    verificationStatus: 'pending'
  },
  {
    name: 'Dr. Priya Desai',
    phone: '9123456705',
    email: 'priya.desai@example.com',
    aadhaar: '888888888888',
    studyBackground: 'MBBS, MS (Gynecology), Safdarjung Hospital',
    specialization: 'Gynecology',
    hospitalId: null,
    verificationStatus: 'pending'
  }
];

const hospitals = [
  {
    hospitalName: 'City General Hospital',
    ceaRegistrationNumber: 'CEA-1001',
    location: {
      address: '123 Main Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560001',
      geo: { type: 'Point', coordinates: [77.5946, 12.9716] }
    },
    contact: { phone: '08022223333', email: 'info@citygeneral.example' },
    verificationStatus: 'verified'
  },
  {
    hospitalName: 'River View Clinic',
    ceaRegistrationNumber: 'CEA-1002',
    location: {
      address: '45 River Street',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      geo: { type: 'Point', coordinates: [73.8567, 18.5204] }
    },
    contact: { phone: '02033334444', email: 'contact@riverview.example' },
    verificationStatus: 'pending'
  },
  {
    hospitalName: 'Apollo Health Center',
    ceaRegistrationNumber: 'CEA-1003',
    location: {
      address: '78 MG Road',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600001',
      geo: { type: 'Point', coordinates: [80.2707, 13.0827] }
    },
    contact: { phone: '04433334444', email: 'info@apollohealth.example' },
    verificationStatus: 'verified'
  },
  {
    hospitalName: 'Fortis Wellness',
    ceaRegistrationNumber: 'CEA-1004',
    location: {
      address: '56 Hospital Avenue',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      geo: { type: 'Point', coordinates: [77.2090, 28.6139] }
    },
    contact: { phone: '01144445555', email: 'contact@fortiswellness.example' },
    verificationStatus: 'pending'
  },
  {
    hospitalName: 'Apollo Hyderabad',
    ceaRegistrationNumber: 'CEA-1005',
    location: {
      address: 'Road No 14, Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500034',
      geo: { type: 'Point', coordinates: [78.4867, 17.3850] }
    },
    contact: { phone: '04055556666', email: 'info@apollohyderabad.example' },
    verificationStatus: 'verified'
  }
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/prana');

  // Idempotent: clear seeded collections so re-seeding is safe.
  await Patient.deleteMany({});
  await Doctor.deleteMany({});
  await Hospital.deleteMany({});
  await AccessConsent.deleteMany({});
  await MedicalRecord.deleteMany({});
  await AccessAuditLog.deleteMany({});

  const hashed = await hashPassword(SEED_PASSWORD);

  const createdPatients = await Patient.create(
    patients.map((p) => ({ ...p, passwordHash: hashed }))
  );
  const createdDoctors = await Doctor.create(
    doctors.map((d) => ({ ...d, passwordHash: hashed }))
  );
  const createdHospitals = await Hospital.create(
    hospitals.map((h) => ({ ...h, passwordHash: hashed }))
  );

  // Create sample Stage 3 data for verified + affiliated doctor/hospital pairs.
  // Affiliate Dr. Anita Rao (verified) with City General Hospital (verified).
  const anita = createdDoctors.find((d) => d.name === 'Dr. Anita Rao');
  const cityGeneral = createdHospitals.find((h) => h.hospitalName === 'City General Hospital');

  if (anita && cityGeneral) {
    anita.hospitalId = cityGeneral.hospitalId;
    anita.verificationStatus = 'verified';
    await anita.save();

    // Sample medical record for patient Ramesh Sharma with consent
    const ramesh = createdPatients.find((p) => p.name === 'Ramesh Sharma');
    const record = await MedicalRecord.create({
      patientId: ramesh.patientId,
      docId: anita.docId,
      hospitalId: cityGeneral.hospitalId,
      visitDate: new Date(),
      diagnosis: 'Hypertension',
      problems: 'Patient reports occasional headaches.',
      medications: 'Amlodipine 5mg once daily',
      testsPerformed: 'Blood pressure measurement, ECG',
      reportSummary: 'Stage 1 hypertension, lifestyle modifications recommended.',
      reportUploads: [],
      lastEditedAt: new Date(),
      isDraft: false
    });

    // Grant consent: Ramesh -> Dr. Anita Rao (approved, 24h)
    const now = new Date();
    await AccessConsent.create({
      patientId: ramesh.patientId,
      doctorId: anita.docId,
      hospitalId: cityGeneral.hospitalId,
      method: 'patient_id',
      status: 'approved',
      expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      revokedAt: null
    });

    // Audit log entry for the consent grant
    await AccessAuditLog.create({
      action: 'consent:grant',
      actorId: ramesh.patientId,
      actorRole: 'patient',
      targetType: 'consent',
      method: 'patient_id',
      details: `Patient ${ramesh.patientId} granted Dr. ${anita.docId} access (24h)`
    });

    // Audit log entry for record creation
    await AccessAuditLog.create({
      action: 'record:create',
      actorId: anita.docId,
      actorRole: 'doctor',
      targetType: 'record',
      targetId: record._id.toString(),
      details: `Doctor ${anita.docId} created record for patient ${ramesh.patientId}`
    });
  }

  console.log('=== PRANA Stage 3 Seed Complete ===');
  console.log(`Seed password (ALL accounts): ${SEED_PASSWORD}`);
  console.log('\nPatients:');
  createdPatients.forEach((p) =>
    console.log(`  ${p.patientId} | ${p.name} | ${p.email}`)
  );
  console.log('\nDoctors:');
  createdDoctors.forEach((d) =>
    console.log(`  ${d.docId} | ${d.name} | ${d.specialization} | status=${d.verificationStatus} | hospital=${d.hospitalId || '-'}`)
  );
  console.log('\nHospitals:');
  createdHospitals.forEach((h) =>
    console.log(`  ${h.hospitalId} | ${h.hospitalName} | CEA=${h.ceaRegistrationNumber} | status=${h.verificationStatus}`)
  );

  await mongoose.disconnect();
  console.log('\nDisconnected. Seeded credentials ready for login.');
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});