import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ComplaintProvider } from './context/ComplaintContext';
import { useAppDispatch } from './store/hooks';
import { restoreSession } from './store/slices/authSlice';
import { ROLES } from './data/mockData';
import MainLayout from './components/MainLayout';
import { ProtectedRoute, PublicOnlyRoute } from './routes/ProtectedRoute';
import LoadingState from './components/common/LoadingState';

// Public Pages
import Home from './pages/Home';
import TrackComplaint from './pages/TrackComplaint';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import NotFound from './pages/NotFound';

// Lazy-loaded Role Pages
const ReportGarbage = lazy(() => import('./pages/ReportGarbage'));
const CitizenDashboard = lazy(() => import('./pages/citizen/CitizenDashboard'));
const CitizenComplaints = lazy(() => import('./pages/citizen/CitizenComplaints'));
const CitizenComplaintDetail = lazy(() => import('./pages/citizen/CitizenComplaintDetail'));
const CitizenProfile = lazy(() => import('./pages/citizen/CitizenProfile'));

const MunicipalDashboard = lazy(() => import('./pages/municipal/MunicipalDashboard'));
const MunicipalComplaints = lazy(() => import('./pages/municipal/MunicipalComplaints'));
const MunicipalComplaintDetail = lazy(() => import('./pages/municipal/MunicipalComplaintDetail'));
const MunicipalEmployees = lazy(() => import('./pages/municipal/MunicipalEmployees'));
const MunicipalProfile = lazy(() => import('./pages/municipal/MunicipalProfile'));

const EmployeeDashboard = lazy(() => import('./pages/employee/EmployeeDashboard'));
const EmployeeTasks = lazy(() => import('./pages/employee/EmployeeTasks'));
const EmployeeTaskDetail = lazy(() => import('./pages/employee/EmployeeTaskDetail'));
const EmployeeProfile = lazy(() => import('./pages/employee/EmployeeProfile'));

function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return (
    <ComplaintProvider>
      <Suspense
        fallback={
          <div className="page">
            <div className="container">
              <LoadingState message="Loading portal view..." />
            </div>
          </div>
        }
      >
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/track" element={<TrackComplaint />} />

            {/* Public-Only Auth Routes */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/login/:role" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* Citizen Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={[ROLES.CITIZEN]} />}>
              <Route path="/citizen" element={<Navigate to="/citizen/dashboard" replace />} />
              <Route path="/citizen/dashboard" element={<CitizenDashboard />} />
              <Route path="/citizen/report" element={<ReportGarbage />} />
              <Route path="/citizen/complaints" element={<CitizenComplaints />} />
              <Route path="/citizen/complaints/:id" element={<CitizenComplaintDetail />} />
              <Route path="/citizen/profile" element={<CitizenProfile />} />
              <Route path="/report" element={<ReportGarbage />} />
            </Route>

            {/* Municipal Officer Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={[ROLES.MUNICIPAL]} />}>
              <Route path="/municipal" element={<Navigate to="/municipal/dashboard" replace />} />
              <Route path="/municipal/dashboard" element={<MunicipalDashboard />} />
              <Route path="/municipal/complaints" element={<MunicipalComplaints />} />
              <Route path="/municipal/complaints/:id" element={<MunicipalComplaintDetail />} />
              <Route path="/municipal/employees" element={<MunicipalEmployees />} />
              <Route path="/municipal/profile" element={<MunicipalProfile />} />
            </Route>

            {/* Sanitation Employee Protected Routes */}
            <Route element={<ProtectedRoute allowedRoles={[ROLES.EMPLOYEE]} />}>
              <Route path="/employee" element={<Navigate to="/employee/dashboard" replace />} />
              <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
              <Route path="/employee/tasks" element={<EmployeeTasks />} />
              <Route path="/employee/tasks/:id" element={<EmployeeTaskDetail />} />
              <Route path="/employee/profile" element={<EmployeeProfile />} />
            </Route>

            {/* 404 Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ComplaintProvider>
  );
}

export default App;
