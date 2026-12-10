import { Suspense, useMemo } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { extractUserRoles, isUserSuperadmin } from '@/utils/rbac';
import { lazyWithRetry } from '@/utils/lazyWithRetry';

const BlogsModule = lazyWithRetry(() => import('@/pages/blogs'));
const Dashboard = lazyWithRetry(() => import('@/pages/dashboard/Dashboard'));
const EventsModule = lazyWithRetry(() => import('@/pages/events'));
const GalleryModule = lazyWithRetry(() => import('@/pages/gallery'));
const CareersModule = lazyWithRetry(() => import('@/pages/careers'));
const StaffModule = lazyWithRetry(() => import('@/pages/staff'));
const CheckInModule = lazyWithRetry(() => import('@/pages/checkin'));
const AttendanceModule = lazyWithRetry(() => import('@/pages/calendar'));
const FinanceModule = lazyWithRetry(() => import('@/pages/finance'));
const GrievanceModule = lazyWithRetry(() => import('@/pages/grievances'));
const AnalyticsModule = lazyWithRetry(() => import('@/pages/analytics'));
const GuestPassModule = lazyWithRetry(() => import('@/pages/guest-pass'));
const RulebookModule = lazyWithRetry(() => import('@/pages/rulebook'));
const SettingsModule = lazyWithRetry(() => import('@/pages/settings'));
const Profile = lazyWithRetry(() => import('@/pages/profile/Profile'));
const BenefitsPerksModule = lazyWithRetry(() => import('@/pages/benefits/pages/index'));
// New Modules
const OrganizationModule = lazyWithRetry(() => import('@/pages/organization'));
const TeamsModule = lazyWithRetry(() => import('@/pages/teams'));
const UsersModule = lazyWithRetry(() => import('@/pages/users'));
const TasksModule = lazyWithRetry(() => import('@/pages/tasks'));
const ProjectsModule = lazyWithRetry(() => import('@/pages/projects'));
const DepartmentsModule = lazyWithRetry(() => import('@/pages/departments'));
const InventoryModule = lazyWithRetry(() => import('@/pages/inventory'));
const ResourceBookingModule = lazyWithRetry(() => import('@/pages/resourcebooking'));
const Forbidden403Page = lazyWithRetry(() => import('@/pages/error/Forbidden403Page'));
const ChannelsModule = lazyWithRetry(() => import('@/pages/channels'));
const EmployeeProfileModule = lazyWithRetry(() => import('@/pages/employee-profile'));
const HiringTeamModule = lazyWithRetry(() => import('@/pages/hiring-team'));

const ContentLoadingFallback = () => (
  <div className="w-full h-64 flex flex-col items-center justify-center gap-3 animate-in fade-in duration-200">
    <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
      <i className="pi pi-spin pi-spinner text-xl" />
    </div>
    <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
      Loading page...
    </span>
  </div>
);

const AppFeature = () => {
  const { user } = useAuth();

  // Memoize permissions check to prevent blocking synchronous JSON.parse on every navigation
  const allowedMap = useMemo(() => {
    const map: Record<string, boolean> = {};

    let visibleSections: Record<string, boolean> = {};
    const savedConfig = localStorage.getItem('erp_sections_config');
    if (savedConfig) {
      try {
        visibleSections = JSON.parse(savedConfig).visibleSections || {};
      } catch {
        // ignore
      }
    }

    let erpRoles: any[] = [];
    const savedRoles = localStorage.getItem('erp_roles');
    if (savedRoles) {
      try {
        erpRoles = JSON.parse(savedRoles);
      } catch {
        // ignore
      }
    }

    if (isUserSuperadmin(user)) {
      const features = [
        'Blogs',
        'Gallery',
        'Events',
        'Careers',
        'Attendance',
        'Finance',
        'Grievances',
        'Guest Pass',
        'Resource Booking',
        'Inventory',
      ];
      for (const f of features) map[f] = true;
      return map;
    }

    const assignedRoles = extractUserRoles(user).map((r) => r.name);
    const assignedRoleObjs = erpRoles.filter((r) =>
      assignedRoles.some((ar) => ar.toLowerCase() === r.name?.toLowerCase())
    );

    const check = (feature: string) => {
      if (visibleSections[feature] === false) return false;

      const lower = feature.toLowerCase();
      let permKey: string | null = null;
      if (lower === 'resource booking') permKey = 'resource_booking';
      if (lower === 'organization' || lower === 'teams' || lower === 'team') permKey = 'users';
      else if (lower === 'tasks') permKey = 'projects';
      else if (lower === 'finance') permKey = 'finance';
      else if (lower === 'inventory') permKey = 'inventory';
      else if (lower === 'settings') permKey = 'settings';
      else if (lower === 'analytics') permKey = 'reports';

      // If user has multiple roles, access is granted if ANY assigned role allows it
      if (permKey && assignedRoleObjs.length > 0) {
        const hasExplicitGrant = assignedRoleObjs.some(
          (roleObj) => roleObj.permissions && roleObj.permissions[permKey] === true
        );
        if (hasExplicitGrant) return true;

        const allDeny = assignedRoleObjs.every(
          (roleObj) => roleObj.permissions && roleObj.permissions[permKey] === false
        );
        if (allDeny) return false;
      }
      return true;
    };

    const features = [
      'Blogs',
      'Gallery',
      'Events',
      'Careers',
      'Attendance',
      'Finance',
      'Grievances',
      'Guest Pass',
      'Resource Booking',
      'Inventory',
    ];
    for (const f of features) {
      map[f] = check(f);
    }

    return map;
  }, [user]);

  return (
    <Suspense fallback={<ContentLoadingFallback />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/org/*" element={<OrganizationModule />} />
        <Route path="/teams/*" element={<TeamsModule />} />
        <Route path="/users/*" element={<UsersModule />} />
        <Route path="/tasks/*" element={<TasksModule />} />
        <Route path="/projects/*" element={<ProjectsModule />} />
        <Route path="/departments/*" element={<DepartmentsModule />} />
        <Route
          path="/inventory/*"
          element={
            (allowedMap['Inventory'] ?? true) ? <InventoryModule /> : <Navigate to="/" replace />
          }
        />

        {/* Social Module Routes */}
        <Route
          path="/social/blogs/*"
          element={allowedMap['Blogs'] ? <BlogsModule /> : <Navigate to="/" replace />}
        />
        <Route
          path="/social/gallery/*"
          element={allowedMap['Gallery'] ? <GalleryModule /> : <Navigate to="/" replace />}
        />
        <Route
          path="/social"
          element={
            allowedMap['Blogs'] ? (
              <Navigate to="/social/blogs" replace />
            ) : allowedMap['Gallery'] ? (
              <Navigate to="/social/gallery" replace />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Legacy route redirects for backward compatibility */}
        <Route
          path="/blogs/*"
          element={allowedMap['Blogs'] ? <BlogsModule /> : <Navigate to="/" replace />}
        />
        <Route path="/gallery/*" element={<Navigate to="/social/gallery" replace />} />

        <Route
          path="/resource-booking/*"
          element={
            (allowedMap['Resource Booking'] ?? true) ? (
              <ResourceBookingModule />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/benefits-perks/*"
          element={
            (allowedMap['Benefits & Perks'] ?? true) ? (
              <BenefitsPerksModule />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        <Route
          path="/events/*"
          element={allowedMap['Events'] ? <EventsModule /> : <Navigate to="/" replace />}
        />
        <Route
          path="/careers/*"
          element={allowedMap['Careers'] ? <CareersModule /> : <Navigate to="/" replace />}
        />
        <Route path="/staff/*" element={<StaffModule />} />
        <Route path="/checkin/*" element={<CheckInModule />} />
        <Route
          path="/calendar/*"
          element={allowedMap['Attendance'] ? <AttendanceModule /> : <Navigate to="/" replace />}
        />
        <Route path="/finance/*" element={<FinanceModule />} />
        <Route
          path="/grievances/*"
          element={allowedMap['Grievances'] ? <GrievanceModule /> : <Navigate to="/" replace />}
        />
        <Route
          path="/analytics/*"
          element={user?.role === 'Admin' ? <AnalyticsModule /> : <Navigate to="/" replace />}
        />
        <Route
          path="/guest-pass/*"
          element={allowedMap['Guest Pass'] ? <GuestPassModule /> : <Navigate to="/" replace />}
        />
        <Route path="/rulebook/*" element={<RulebookModule />} />
        <Route path="/channels/*" element={<ChannelsModule />} />
        <Route path="/profile-completion" element={<EmployeeProfileModule fullPage={true} />} />
        <Route path="/hiring-team/*" element={<HiringTeamModule />} />
        <Route path="/settings/*" element={<SettingsModule />} />
        <Route path="/403" element={<Forbidden403Page />} />
      </Routes>
    </Suspense>
  );
};

export default AppFeature;
