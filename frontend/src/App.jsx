import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';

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

        {/* Protected dashboards — each guarded by the matching role only */}
        <Route path="/dashboard/patient" element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Layout>
              <DashboardPatient />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/doctor" element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <Layout>
              <DashboardDoctor />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/hospital" element={
          <ProtectedRoute allowedRoles={['hospital']}>
            <Layout>
              <DashboardHospital />
            </Layout>
          </ProtectedRoute>
        } />
        <Route path="/dashboard/admin" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Layout>
              <DashboardAdmin />
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </AuthProvider>
  );
}
