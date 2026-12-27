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
      </Routes>
    </AuthProvider>
  );
}
