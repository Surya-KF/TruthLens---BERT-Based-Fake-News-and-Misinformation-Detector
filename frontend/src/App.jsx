import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import ThemeToggle from './components/ThemeToggle';
import { pageTransition } from './motion/config';

// Route-level code splitting
const Home      = lazy(() => import('./pages/Home'));
const Login     = lazy(() => import('./pages/Login'));
const Register  = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

// Shared loading spinner
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-pro-bg">
    <div className="relative flex flex-col items-center gap-4">
      <div className="w-10 h-10 rounded-full border-[3px] border-pro-border border-t-pro-blue animate-spin" />
      <p className="text-sm text-pro-sub font-medium">Loading…</p>
    </div>
  </div>
);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <PageLoader />;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Public Route (redirect to dashboard if logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <PageLoader />;
  }
  
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

// Animated route wrapper
const PageWrapper = ({ children }) => (
  <motion.div {...pageTransition} style={{ willChange: 'transform, opacity, filter' }}>
    {children}
  </motion.div>
);

const ROUTE_META = {
  '/': {
    title: 'TruthLens — Free Fake News Detector & Fact-Checking Tool',
    canonical: 'https://truth-lens-bert-based-fake-news-and.vercel.app/',
  },
  '/login': {
    title: 'Sign In — TruthLens Fact-Checking Studio',
    canonical: 'https://truth-lens-bert-based-fake-news-and.vercel.app/login',
  },
  '/register': {
    title: 'Create Free Account — TruthLens Fact-Checking Studio',
    canonical: 'https://truth-lens-bert-based-fake-news-and.vercel.app/register',
  },
  '/dashboard': {
    title: 'Dashboard — TruthLens Fact-Checking Studio',
    canonical: 'https://truth-lens-bert-based-fake-news-and.vercel.app/dashboard',
  },
};

function AppRoutes() {
  const location = useLocation();
  const { calmMode } = useTheme();

  useEffect(() => {
    const meta = ROUTE_META[location.pathname] || ROUTE_META['/'];
    document.title = meta.title;
    const link = document.querySelector('link[rel="canonical"]');
    if (link) link.setAttribute('href', meta.canonical);
  }, [location.pathname]);

  return (
    <MotionConfig reducedMotion={calmMode ? 'always' : 'user'}>
      <AnimatePresence mode="wait">
        <Suspense fallback={<PageLoader />} key={location.pathname}>
          <Routes location={location}>
          <Route path="/" element={
            <PublicRoute>
              <PageWrapper><Home /></PageWrapper>
            </PublicRoute>
          } />
          <Route path="/login" element={
            <PublicRoute>
              <PageWrapper><Login /></PageWrapper>
            </PublicRoute>
          } />
          <Route path="/register" element={
            <PublicRoute>
              <PageWrapper><Register /></PageWrapper>
            </PublicRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <PageWrapper><Dashboard /></PageWrapper>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ThemeToggle />
      </Suspense>
    </AnimatePresence>
    </MotionConfig>
  );
}

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
