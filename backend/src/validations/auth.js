import { z } from 'zod';

/** Shared field validators */
const password = z
  .string({ required_error: 'Password is required' })
  .min(6, 'Password must be at least 6 characters');

const aadhaar = z
  .string({ required_error: 'Aadhaar is required' })
  .regex(/^\d{12}$/, 'Aadhaar must be a 12-digit number');

const phone = z
  .string({ required_error: 'Phone is required' })
  .regex(/^\d{10}$/, 'Phone must be a 10-digit number');

const email = z
  .string({ required_error: 'Email is required' })
  .email('Invalid email address');

const name = z
  .string({ required_error: 'Name is required' })
  .trim()
  .min(2, 'Name must be at least 2 characters');

export const patientRegisterSchema = z.object({
  name,
  email,
  phone,
  aadhaar,
  password,
  confirmPassword: z.string().optional()
});

export const doctorRegisterSchema = z.object({
  name,
  phone,
  email,
  aadhaar,
  studyBackground: z
    .string({ required_error: 'Study background is required' })
    .min(2),
  specialization: z
    .string({ required_error: 'Specialization is required' })
    .min(2),
  password,
  confirmPassword: z.string().optional(),
  hospitalId: z.string().trim().optional().nullable()
});

export const hospitalRegisterSchema = z.object({
  hospitalName: z
    .string({ required_error: 'Hospital name is required' })
    .trim()
    .min(2),
  ceaRegistrationNumber: z
    .string({ required_error: 'CEA registration number is required' })
    .trim(),
  password,
  confirmPassword: z.string().optional(),
  'location.address': z.string().trim().optional(),
  'location.city': z.string().trim().optional(),
  'location.state': z.string().trim().optional(),
  'location.pincode': z.string().trim().optional(),
  'contact.phone': z.string().trim().optional(),
  'contact.email': z.string().email().trim().optional().nullable()
});

const identifierOrAadhaar = z
  .string({ required_error: 'ID or Aadhaar is required' })
  .min(1);

export const patientLoginSchema = z.object({
  identifier: identifierOrAadhaar, // patientId or aadhaar
  password: z.string({ required_error: 'Password is required' })
});

export const doctorLoginSchema = z.object({
  identifier: identifierOrAadhaar, // docId or aadhaar
  password: z.string({ required_error: 'Password is required' })
});

export const hospitalLoginSchema = z.object({
  hospitalId: z
    .string({ required_error: 'Hospital ID is required' })
    .min(1),
  password: z.string({ required_error: 'Password is required' })
});

export const adminLoginSchema = z.object({
  code: z
    .string({ required_error: 'Admin code is required' })
    .regex(/^\d{10}$/, 'Admin code must be a 10-digit number')
});

export const passwordChangeSchema = z.object({
  password,
  confirmPassword: z
    .string()
    .refine((val, ctx) => {
      // refined at controller level against password field
      return true;
    })
});
