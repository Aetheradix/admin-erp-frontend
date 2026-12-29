import Header from './Header';
import { GlobalBreadcrumb } from './GlobalBreadcrumb';
import Sidebar from './sidebar/Sidebar';
import { AnimatePresence, motion } from 'framer-motion';
import { Suspense, lazy, useState, useEffect, useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { ConfirmDialog } from '@/shared/components/ui/composed/ConfirmDialog';
import { Toast } from '@/shared/components/ui/composed/Toast';

import { Tooltip } from 'antd';
import { Sparkles, Calendar, ChevronRight, X, AlertTriangle } from 'lucide-react';
import { useSessionTimeout } from '@/hooks/useSessionTimeout';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { getRelevantHappeningEvent, useEventClock, useGetEventsQuery } from '@/features/operations';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { PageAccessGuard } from '@/app/guards/PageAccessGuard';
import { useAuth } from '@/hooks/useAuth';
import {
  getEmployeeProfile,
  getFormConfiguration,
  calculateCompletionPercentage,
  type ProfileCompletionData,
} from '@/services/employeeProfileService';
import { NewUserWelcomeModal } from '@/shared/components/ui/composed/NewUserWelcomeModal';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { StickyNotesManager } from '@/features/operations';
// eslint-disable-next-line no-restricted-imports -- TRANSITIONAL: shared layout composes feature widgets until this composition moves into the app layer
import { FloatingMessagingDock } from '@/features/operations';

const GeminiAiDrawer = lazy(() =>
  import('@/shared/components/ui/composed/GeminiAiDrawer').then((module) => ({
    default: module.GeminiAiDrawer,
  }))
);
const EmployeeProfileCompletion = lazy(() =>
  import('@/features/employees/components/employee-profile/EmployeeProfileCompletion')
);

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [dismissedEventId, setDismissedEventId] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [profileRefresh, setProfileRefresh] = useState(0);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  useEffect(() => {
    const handleUpdate = () => setProfileRefresh((p) => p + 1);
    window.addEventListener('aether_employee_profiles_updated', handleUpdate);
    window.addEventListener('auth_user_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('aether_employee_profiles_updated', handleUpdate);
      window.removeEventListener('auth_user_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Check employee profile completion state
  const empProfile = useMemo<ProfileCompletionData | null>(() => {
    if (!user) return null;
    // Try email first (profiles are stored by email in seeded/localStorage data)
    const byEmail = user.email ? getEmployeeProfile(user.email) : null;
    return byEmail ?? (user.id ? getEmployeeProfile(user.id) : null);
    // Profile data is stored outside React and refreshed by these signals.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isProfileModalOpen, profileRefresh]);

  const formConfig = useMemo(() => getFormConfiguration(), []);

  const profilePct = useMemo(() => {
    return calculateCompletionPercentage(empProfile, formConfig);
  }, [empProfile, formConfig]);

  const isProfileIncomplete = profilePct < 100;

  // ONLY show welcome popup for newly invited users coming from onboarding flow!
  useEffect(() => {
    const isNewlyInvited = sessionStorage.getItem('newly_invited_user_onboarded') === 'true';
    const isDismissed = sessionStorage.getItem('new_user_welcome_dismissed') === 'true';

    if (user && isNewlyInvited && !isDismissed && location.pathname !== '/profile-completion') {
      setIsWelcomeModalOpen(true);
    }
  }, [user, location.pathname]);

  const { data: events = [] } = useGetEventsQuery();
  const eventNow = useEventClock(events);
  const activeEvent = useMemo(
    () => getRelevantHappeningEvent(events, eventNow),
    [events, eventNow]
  );
  const shouldShowRevisionBanner =
    showBanner &&
    empProfile?.status === 'changes_required' &&
    location.pathname !== '/profile-completion';
  const shouldShowEventBanner = activeEvent !== null && String(activeEvent.id) !== dismissedEventId;

  useSessionTimeout();

  return (
    <div className="app-shell flex h-screen w-full bg-background text-foreground overflow-hidden selection:bg-primary selection:text-background relative font-body">
      <ConfirmDialog />
      <Toast />
      {isCopilotOpen && (
        <Suspense fallback={null}>
          <GeminiAiDrawer visible onClose={() => setIsCopilotOpen(false)} />
        </Suspense>
      )}

      {/* Floating Aether Copilot Trigger Button (Calm Dark single accent, no glow/scale) */}
      <Tooltip title="Aether Copilot" placement="left" mouseEnterDelay={0.3}>
        <button
          type="button"
          onClick={() => setIsCopilotOpen(true)}
          aria-label="Open Aether Copilot (Gemini AI)"
          className="fixed bottom-6 right-6 z-40 w-11 h-11 rounded-[10px] bg-primary hover:bg-primary-hover text-primary-foreground flex items-center justify-center transition-colors duration-150 cursor-pointer">
          <Sparkles size={18} />
        </button>
      </Tooltip>

      {/* Sidebar Overlay for Mobile */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/55 z-30 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col relative overflow-hidden h-full bg-background">
        <Header
          onMenuClick={toggleSidebar}
          onCopilotClick={() => setIsCopilotOpen(true)}
          profileCompletionPct={isProfileIncomplete ? profilePct : undefined}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
        />

        {/* Single Slim Dismissible Strip (prioritizes urgent revisions, else active event) */}
        {(shouldShowRevisionBanner || shouldShowEventBanner) && (
          <div className="bg-surface-elevated border-b border-border-subtle px-4 sm:px-6 h-10 flex items-center justify-between gap-3">
            {shouldShowRevisionBanner ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0 text-xs">
                  <AlertTriangle size={14} className="text-warning shrink-0" />
                  <span className="font-medium text-warning shrink-0">Revisions required</span>
                  <span className="text-muted truncate">
                    {empProfile.reviewNotes ||
                      'Hiring team requested updates to your submitted onboarding documents.'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsProfileModalOpen(true)}
                    className="px-2.5 py-1 rounded-[10px] text-xs font-medium text-foreground hover:bg-surface-hover transition-colors duration-150 flex items-center gap-1 cursor-pointer">
                    <span>Fix now</span>
                    <ChevronRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBanner(false)}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-foreground hover:bg-surface-hover transition-colors duration-150 cursor-pointer"
                    aria-label="Dismiss notification strip">
                    <X size={14} />
                  </button>
                </div>
              </>
            ) : shouldShowEventBanner && activeEvent ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0 text-xs">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
                  <Calendar size={13} className="text-muted shrink-0" />
                  <span className="font-medium text-muted shrink-0 hidden sm:inline">
                    Happening event
                  </span>
                  <span className="text-foreground font-medium truncate">{activeEvent.title}</span>
                  {activeEvent.time && (
                    <span className="text-muted hidden md:inline shrink-0">
                      · {activeEvent.time}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/events')}
                    className="px-2.5 py-1 rounded-[10px] text-xs font-medium text-foreground hover:bg-surface-hover transition-colors duration-150 flex items-center gap-1 cursor-pointer">
                    <span>View Event</span>
                    <ChevronRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedEventId(String(activeEvent.id))}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-foreground hover:bg-surface-hover transition-colors duration-150 cursor-pointer"
                    aria-label="Dismiss event notification banner">
                    <X size={14} />
                  </button>
                </div>
              </>
            ) : null}
          </div>
        )}

        <GlobalBreadcrumb />

        <main className="app-main flex-1 min-w-0 overflow-y-auto p-3 sm:p-5 lg:p-6 bg-background custom-scrollbar">
          <div
            key={location.key}
            className="app-page-content min-w-0 max-w-full mx-auto animate-in fade-in slide-in-from-bottom-2 duration-200">
            <PageAccessGuard>
              <Outlet />
            </PageAccessGuard>
          </div>
        </main>
      </div>

      {/* Welcome Modal for Newly Invited User */}
      <NewUserWelcomeModal
        visible={isWelcomeModalOpen}
        userName={user?.username || 'Team Member'}
        userEmail={user?.email}
        userRole={user?.role}
        department={user?.department}
        onClose={() => {
          setIsWelcomeModalOpen(false);
          sessionStorage.setItem('new_user_welcome_dismissed', 'true');
        }}
      />

      {/* On-Demand Profile Completion Modal */}
      {isProfileModalOpen && (
        <Suspense fallback={null}>
          <EmployeeProfileCompletion
            fullPage={false}
            onClose={() => setIsProfileModalOpen(false)}
          />
        </Suspense>
      )}
      {/* Global Sticky Notes / Floating Quick Notes */}
      <StickyNotesManager />
      {/* LinkedIn-style Persistent Side Messaging Dock & Live Arrival Notifications */}
      <FloatingMessagingDock />
    </div>
  );
}
