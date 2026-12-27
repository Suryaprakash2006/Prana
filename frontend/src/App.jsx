import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// Pages
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import HospitalLogin from './pages/HospitalLogin.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import RegisterPatient from './pages/RegisterPatient.jsx';
import RegisterDoctor from './pages/RegisterDoctor.jsx';
import RegisterHospital from './pages/RegisterHospital.jsx';
import DashboardPatient from './pages/DashboardPatient.jsx';
import DashboardDoctor from './pages/DashboardDoctor.jsx';
import DashboardHospital from './pages/DashboardHospital.jsx';
import DashboardAdmin from './pages/DashboardAdmin.jsx';
import AdminHospitals from './pages/AdminHospitals.jsx';
import AdminHospitalDetail from './pages/AdminHospitalDetail.jsx';
import HospitalDoctorRequests from './pages/HospitalDoctorRequests.jsx';
import HospitalDoctorsList from './pages/HospitalDoctorsList.jsx';
import DoctorHospitalSearch from './pages/DoctorHospitalSearch.jsx';
import NearbyHospitals from './pages/NearbyHospitals.jsx';
// Stage 3 pages
import PatientRecords from './pages/PatientRecords.jsx';
import PatientQRGenerator from './pages/PatientQRGenerator.jsx';
import PatientConsentManager from './pages/PatientConsentManager.jsx';
import DoctorNewPatient from './pages/DoctorNewPatient.jsx';
import DoctorPreviousPatients from './pages/DoctorPreviousPatients.jsx';
import HospitalAppointments from './pages/HospitalAppointments.jsx';
import HospitalConsents from './pages/HospitalConsents.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register/patient" element={<RegisterPatient />} />
        <Route path="/register/doctor" element={<RegisterDoctor />} />
        <Route path="/register/hospital" element={<RegisterHospital />} />
        <Route path="/hospital/login" element={<HospitalLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Nearby hospitals — accessible to any authenticated user */}
        <Route path="/nearby-hospitals" element={
          <ProtectedRoute allowedRoles={['patient', 'doctor', 'hospital', 'admin']}>
            <Layout>
              <ErrorBoundary>
                <NearbyHospitals />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Protected dashboards — each guarded by the matching role only */}
        <Route path="/dashboard/patient" element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Layout>
              <ErrorBoundary>
                <DashboardPatient />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/doctor" element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <Layout>
              <ErrorBoundary>
                <DashboardDoctor />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/hospital" element={
          <ProtectedRoute allowedRoles={['hospital']}>
            <Layout>
              <ErrorBoundary>
                <DashboardHospital />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout>
              <ErrorBoundary>
                <DashboardAdmin />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Admin: Hospital verification */}
        <Route path="/admin/hospitals" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout>
              <ErrorBoundary>
                <AdminHospitals />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/admin/hospitals/:hospitalId" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout>
              <ErrorBoundary>
                <AdminHospitalDetail />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Hospital: Doctor verification */}
        <Route path="/dashboard/hospital/requests" element={
          <ProtectedRoute allowedRoles={['hospital']}>
            <Layout>
              <ErrorBoundary>
                <HospitalDoctorRequests />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/hospital/doctors" element={
          <ProtectedRoute allowedRoles={['hospital']}>
            <Layout>
              <ErrorBoundary>
                <HospitalDoctorsList />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Doctor: Hospital application */}
        <Route path="/dashboard/doctor/hospitals" element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <Layout>
              <ErrorBoundary>
                <DoctorHospitalSearch />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Stage 3: Patient portals */}
        <Route path="/dashboard/patient/records" element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Layout>
              <ErrorBoundary>
                <PatientRecords />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/patient/qr-generator" element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Layout>
              <ErrorBoundary>
                <PatientQRGenerator />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/patient/consents" element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Layout>
              <ErrorBoundary>
                <PatientConsentManager />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Stage 3: Doctor portals */}
        <Route path="/dashboard/doctor/new-patient" element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <Layout>
              <ErrorBoundary>
                <DoctorNewPatient />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/doctor/previous-patients" element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <Layout>
              <ErrorBoundary>
                <DoctorPreviousPatients />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/doctor/records" element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <Layout>
              <ErrorBoundary>
                <DoctorRecords />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />

        {/* Stage 3: Hospital portals */}
        <Route path="/dashboard/hospital/appointments" element={
          <ProtectedRoute allowedRoles={['hospital']}>
            <Layout>
              <ErrorBoundary>
                <HospitalAppointments />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/hospital/consents" element={
          <ProtectedRoute allowedRoles={['hospital']}>
            <Layout>
              <ErrorBoundary>
                <HospitalConsents />
              </ErrorBoundary>
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </AuthProvider>
  );
}
