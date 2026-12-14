import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { ErrorBoundary } from '@/shared/components/ui/composed/ErrorBoundary';
import { initGlobalSyncListener } from '@/services/syncService';
import { PageAccessGuard } from '@/app/guards/PageAccessGuard';

const LoginPage = lazy(() => import('@/features/auth').then(m => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import('@/features/auth').then(m => ({ default: m.SignupPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth').then(m => ({ default: m.ForgotPasswordPage })));
const AdminApproval = lazy(() => import('@/features/auth').then(m => ({ default: m.AdminApproval })));
const OnboardingPage = lazy(() => import('@/features/auth').then(m => ({ default: m.OnboardingPage })));
const PostLoginOnboarding = lazy(() => import('@/features/auth').then(m => ({ default: m.PostLoginOnboarding })));
const AppLayout = lazy(() => import('@/shared/components/layout/AppLayout'));
const AppFeature = lazy(() => import('@/app/router/AppRouter'));

const LoadingScreen = () => (
  <div className="w-full h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4 animate-pulse">
      <div className="w-16 h-16 rounded-3xl bg-primary/20 flex items-center justify-center text-primary">
        <i className="pi pi-spin pi-spinner text-3xl" />
      </div>
      <span className="text-[10px] font-black uppercase tracking-widest text-primary">
        Initializing AetherERP...
      </span>
    </div>
  </div>
);

const ProtectedApp = () => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  // If user is mid-onboarding (temp password not changed OR profile incomplete)
  // redirect to the dedicated onboarding screen instead of the main app
  const needsOnboarding = user?.is_temporary_password === true || user?.is_onboarded === false;

  if (needsOnboarding) {
    return <Navigate to="/auth/onboarding-setup" replace />;
  }

  return (
    <PageAccessGuard>
      <AppLayout />
    </PageAccessGuard>
  );
};

function App() {
  useEffect(() => {
    initGlobalSyncListener();
  }, []);

  return (
    <ErrorBoundary fallbackTitle="Application Error Encountered">
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/signup" element={<SignupPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/approve-admin" element={<AdminApproval />} />
          <Route path="/auth/onboarding" element={<OnboardingPage />} />
          {/* Post-login mandatory onboarding (temp password â†’ profile) */}
          <Route path="/auth/onboarding-setup" element={<PostLoginOnboarding />} />

          {/* Redirects for convenience */}
          <Route path="/login" element={<Navigate to="/auth/login" replace />} />
          <Route path="/signup" element={<Navigate to="/auth/signup" replace />} />
          <Route path="/onboarding" element={<Navigate to="/auth/onboarding" replace />} />
          <Route
            path="/forgot-password"
            element={<Navigate to="/auth/forgot-password" replace />}
          />

          <Route element={<ProtectedApp />}>
            <Route path="/*" element={<AppFeature />} />
          </Route>

          {/* Catch-all: redirect any unresolved route back to root */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;
