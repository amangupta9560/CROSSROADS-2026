import { Component, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Navbar from './Pages/Navbar.jsx';
import Footer from './Pages/Footer.jsx';
import BroadcastBanner from './Components/BroadcastBanner.jsx';
import TentativeRegistrationModal from './Components/common/TentativeRegistrationModal.jsx';

// Route-level code splitting for faster initial load and smaller bundles
const Home = lazy(() => import('./Pages/Home.jsx'));
const About = lazy(() => import('./Pages/About.jsx'));
const Contact = lazy(() => import('./Pages/Contact.jsx'));
const Events = lazy(() => import('./Pages/Events.jsx'));
const Schedule = lazy(() => import('./Pages/Schedule.jsx'));
const Team = lazy(() => import('./Pages/Team.jsx'));
const EventRegistration = lazy(() => import('./Components/EventRegistration.jsx'));
const AdminLogin = lazy(() => import('./Components/AdminLogin.jsx'));
const AdminDashboard = lazy(() => import('./Components/AdminDashboard.jsx'));
const CoordinatorLogin = lazy(() => import('./Components/coordinator/CoordinatorLogin.jsx'));
const CoordinatorDashboard = lazy(() => import('./Components/coordinator/CoordinatorDashboard.jsx'));
const StudentLogin = lazy(() => import('./Components/student/StudentLogin.jsx'));
const StudentChangePassword = lazy(() => import('./Components/student/StudentChangePassword.jsx'));
const StudentForgotPassword = lazy(() => import('./Components/student/StudentForgotPassword.jsx'));
const StudentResetPassword = lazy(() => import('./Components/student/StudentResetPassword.jsx'));
const StudentDashboard = lazy(() => import('./Components/student/StudentDashboard.jsx'));
const Attendance = lazy(() => import('./Pages/Attendence.jsx'));
const NotFound = lazy(() => import('./Pages/NotFound.jsx'));

const RouteLoader = () => (
  <div
    role="status"
    aria-label="Loading page"
    className="min-h-[85dvh] bg-[#f5f6fa] text-[#223668] flex flex-col items-center justify-center px-4 pt-28"
  >
    <div className="w-10 h-10 rounded-full border-2 border-[#223668]/20 border-t-[#c88c32] animate-spin mb-3" />
    <span className="lc-font-heading text-xs font-bold uppercase tracking-[0.2em] text-[#223668]/85">
      Loading CROSSROADS 2k27...
    </span>
  </div>
);

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[85dvh] ss-navy-hero text-white flex flex-col items-center justify-center px-6 text-center">
          <h1 className="lc-font-display text-2xl sm:text-3xl font-extrabold mb-3">
            CROSSROADS <span className="text-[#dec8a0]">2k27</span>
          </h1>
          <p className="text-sm text-white/80 max-w-md mb-6">
            A display refresh is needed to continue smoothly.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const LegacyRegisterRedirect = () => {
  const location = useLocation();
  return <Navigate to={`/register${location.search || ''}`} replace />;
};

// Reusable layout with coordinated top Broadcast Banner + Navbar stack (scrolls naturally with page) and Footer
const MainLayout = ({ children }) => {
  return (
    <div className="contents">
      <div className="absolute top-0 left-0 right-0 z-[100] pointer-events-none">
        <div className="pointer-events-auto">
          <BroadcastBanner />
        </div>
        <Navbar />
      </div>
      {children}
      <Footer />
    </div>
  );
};

const App = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <AppErrorBoundary>
          <TentativeRegistrationModal />
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              {/* Public Pages */}
              <Route path="/" element={<MainLayout><Home /></MainLayout>} />
              <Route path="/about" element={<MainLayout><About /></MainLayout>} />
              <Route path="/events/:eventSlug?" element={<MainLayout><Events /></MainLayout>} />
              <Route path="/schedule" element={<MainLayout><Schedule /></MainLayout>} />
              <Route path="/team" element={<MainLayout><Team /></MainLayout>} />
              <Route path="/register" element={<MainLayout><EventRegistration /></MainLayout>} />
              <Route path="/event-registration" element={<LegacyRegisterRedirect />} />
              <Route path="/contact" element={<MainLayout><Contact /></MainLayout>} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/attendence" element={<Navigate to="/attendance" replace />} />

              {/* Admin Pages — Dedicated workspace without public Navbar or Footer */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/rsvp" element={<AdminDashboard initialTab="rsvp" />} />

              {/* Student Leader Portal — Exclusive Team Leader Dashboard & RSVP */}
              <Route path="/student/login" element={<StudentLogin />} />
              <Route path="/student/change-password" element={<StudentChangePassword />} />
              <Route path="/student/forgot-password" element={<StudentForgotPassword />} />
              <Route path="/student/reset-password" element={<StudentResetPassword />} />
              <Route path="/student/dashboard" element={<StudentDashboard />} />

              {/* Event Coordinator Portal — Read-only event-scoped workspace */}
              <Route path="/coordinator/login" element={<CoordinatorLogin />} />
              <Route path="/coordinator/dashboard" element={<CoordinatorDashboard />} />

              {/* Custom 404 Page */}
              <Route path="*" element={<MainLayout><NotFound /></MainLayout>} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </Router>
    </MotionConfig>
  );
};

export default App;
