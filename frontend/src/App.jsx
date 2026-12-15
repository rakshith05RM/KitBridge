import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute, homeForRole } from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { EquipmentBrowsePage } from './pages/student/EquipmentBrowsePage';
import { MyRequestsPage } from './pages/student/MyRequestsPage';
import { StudentOverduePage } from './pages/student/StudentOverduePage';
import { StudentHistoryPage } from './pages/student/StudentHistoryPage';
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { PendingApprovalsPage } from './pages/manager/PendingApprovalsPage';
import { IssuePage } from './pages/manager/IssuePage';
import { ReturnsPage } from './pages/manager/ReturnsPage';
import { ManagerOverduePage } from './pages/manager/ManagerOverduePage';
import { EquipmentManagePage } from './pages/manager/EquipmentManagePage';
import { ManagerReportsPage } from './pages/manager/ManagerReportsPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { UsersPage } from './pages/admin/UsersPage';
import { InstitutionProfilePage } from './pages/admin/InstitutionProfilePage';
import { AdminEquipmentPage } from './pages/admin/AdminEquipmentPage';
import { AdminHistoryPage } from './pages/admin/AdminHistoryPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import './App.css';

const studentLinks = [
  { to: '/student/dashboard', label: 'Dashboard' },
  { to: '/student/equipment', label: 'Equipment' },
  { to: '/student/requests', label: 'My Requests' },
  { to: '/student/overdue', label: 'Overdue' },
  { to: '/student/history', label: 'History' },
];

const managerLinks = [
  { to: '/manager/dashboard', label: 'Dashboard' },
  { to: '/manager/approvals', label: 'Approvals' },
  { to: '/manager/issue', label: 'Issue' },
  { to: '/manager/returns', label: 'Returns' },
  { to: '/manager/overdue', label: 'Overdue' },
  { to: '/manager/equipment', label: 'Equipment' },
  { to: '/manager/reports', label: 'Reports' },
];

const adminLinks = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/institution', label: 'Institution' },
  { to: '/admin/equipment', label: 'Equipment' },
  { to: '/admin/history', label: 'History' },
  { to: '/admin/reports', label: 'Reports' },
];

const RootRedirect = () => {
  const { user, checking, isAuthenticated } = useAuth();
  if (checking) return <div className="page-center">Loading KitBridge…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(user.role)} replace />;
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route element={<ProtectedRoute roles={['student']} />}>
        <Route element={<Layout links={studentLinks} />}>
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/equipment" element={<EquipmentBrowsePage />} />
          <Route path="/student/requests" element={<MyRequestsPage />} />
          <Route path="/student/overdue" element={<StudentOverduePage />} />
          <Route path="/student/history" element={<StudentHistoryPage />} />
        </Route>
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['sports_manager', 'institution_admin']} />
        }
      >
        <Route element={<Layout links={managerLinks} />}>
          <Route path="/manager/dashboard" element={<ManagerDashboard />} />
          <Route path="/manager/approvals" element={<PendingApprovalsPage />} />
          <Route path="/manager/issue" element={<IssuePage />} />
          <Route path="/manager/returns" element={<ReturnsPage />} />
          <Route path="/manager/overdue" element={<ManagerOverduePage />} />
          <Route path="/manager/equipment" element={<EquipmentManagePage />} />
          <Route path="/manager/reports" element={<ManagerReportsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['institution_admin']} />}>
        <Route element={<Layout links={adminLinks} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route
            path="/admin/institution"
            element={<InstitutionProfilePage />}
          />
          <Route path="/admin/equipment" element={<AdminEquipmentPage />} />
          <Route path="/admin/history" element={<AdminHistoryPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
