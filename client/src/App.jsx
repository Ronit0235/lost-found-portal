import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop, { ScrollRestoration } from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';

// Pages
import Home           from './pages/Home';
import Login          from './pages/Login';
import Register       from './pages/Register';
import ItemList       from './pages/ItemList';
import ItemDetail     from './pages/ItemDetail';
import ReportItem     from './pages/ReportItem';
import Dashboard      from './pages/Dashboard';
import Chat           from './pages/Chat';
import AdminDashboard from './pages/AdminDashboard';
import MapViewPage    from './pages/MapViewPage';
import AnalyticsPage  from './pages/AnalyticsPage';
import NotFound       from './pages/NotFound';

// ── Route guards ──────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage label="Loading…" />;
  return user ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullPage />;
  return !user ? children : <Navigate to="/" replace />;
};

// Pages that use full-height layout (no footer, no standard scroll)
const FULLSCREEN_PATHS = ['/chat', '/map'];

function AppShell() {
  const location = useLocation();
  const isFullscreen = FULLSCREEN_PATHS.some(p => location.pathname.startsWith(p));

  return (
    <div className={`bg-[var(--bg)] ${isFullscreen ? 'h-screen flex flex-col overflow-hidden' : 'min-h-screen flex flex-col'}`}>
      <ScrollRestoration />
      <Navbar />

      <main className={`${isFullscreen ? 'flex-1 overflow-hidden' : 'flex-1'}`}>
        <AnimatePresence mode="wait" initial={false}>
          <Routes location={location} key={location.pathname}>
            {/* Public */}
            <Route path="/"             element={<Home />} />
            <Route path="/items"        element={<ItemList />} />
            <Route path="/items/:id"    element={<ItemDetail />} />
            <Route path="/map"          element={<MapViewPage />} />

            {/* Auth */}
            <Route path="/login"        element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register"     element={<PublicRoute><Register /></PublicRoute>} />

            {/* Protected */}
            <Route path="/report"       element={<ProtectedRoute><ReportItem /></ProtectedRoute>} />
            <Route path="/report/:id"   element={<ProtectedRoute><ReportItem /></ProtectedRoute>} />
            <Route path="/dashboard"    element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/chat"         element={<ProtectedRoute><Chat /></ProtectedRoute>} />
            <Route path="/chat/:userId" element={<ProtectedRoute><Chat /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin"        element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/analytics"    element={<AdminRoute><AnalyticsPage /></AdminRoute>} />

            {/* 404 */}
            <Route path="*"             element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </main>

      {!isFullscreen && <Footer />}
      <ScrollToTop />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary showDetails={false}>
      <AuthProvider>
        <Router>
          <AppShell />
          <Toaster
            position="bottom-right"
            gutter={10}
            containerStyle={{ zIndex: 9999 }}
            toastOptions={{ duration: 3500 }}
          />
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}
