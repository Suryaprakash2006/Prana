import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import session from 'express-session';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.js';
import hospitalRoutes from './routes/hospital.js';
import doctorRoutes from './routes/doctor.js';
import recordsRoutes from './routes/records.js';
import consentsRoutes from './routes/consents.js';
import auditRoutes from './routes/audit.js';
import patientsRoutes from './routes/patients.js';

const app = express();
const PORT = process.env.PORT || 4000;

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// CORS with credentials for the Vite dev server
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);

app.use(express.json());
app.use(cookieParser());

app.use(
  session({
    name: 'connect.sid',
    secret: process.env.SESSION_SECRET || 'prana-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // set true behind HTTPS in production
      maxAge: 1000 * 60 * 60 * 24 // 24 hours
    }
  })
);

app.get('/health', (_req, res) => res.json({ ok: true, service: 'prana-backend' }));

app.use('/api/auth', authRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/records', recordsRoutes);
app.use('/api/consents', consentsRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/patients', patientsRoutes);

const start = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/prana');
  app.listen(PORT, () => {
    console.log(`PRANA backend listening on http://localhost:${PORT}`);
    console.log(`CORS origins: ${allowedOrigins.join(', ')}`);
  });
};

start().catch((err) => {
  console.error('Failed to start PRANA backend:', err);
  process.exit(1);
});

export default app;