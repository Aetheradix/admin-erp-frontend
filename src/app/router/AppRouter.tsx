import { Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { usePermission, useSectionAccess } from '@/features/permissions';
import { isSuperAdmin, isAdminRole } from '@/domain/permissions';
import {
  AnalyticsModule,
  AttendanceModule,
  BenefitsPerksModule,
  BlogsModule,
  CareersModule,
  ChannelsModule,
  CheckInModule,
  Dashboard,
  DepartmentsModule,
  EmployeeProfileModule,
  EventsModule,
  FinanceModule,
  Forbidden403Page,
  GalleryModule,
  GrievanceModule,
  GuestPassModule,
  HiringTeamModule,
  InventoryModule,
  OrganizationModule,
  Profile,
  ProjectsModule,
  ResourceBookingModule,
  RulebookModule,
  SettingsModule,
  StaffModule,
  TasksModule,
  TeamsModule,
  UsersModule,
} from './lazyRoutes';

const ContentLoadingFallback = () => (
  <div className="w-full h-64 flex flex-col items-center justify-center gap-3 animate-in fade-in duration-200">
    <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
      <Loader2 className="w-5 h-5 animate-spin" />
    </div>
    <span className="text-[11px] font-bold text-muted uppercase tracking-wider">
      Loading page...
    </span>
  </div>
);

const AppRouter = () => {
  const { user } = useAuth();
  const { hasPermission, isSuperadmin } = usePermission();

  // Feature-section access resolved once per user (see docs/CLEAN_ARCHITECTURE.md).
  const allowedMap = useSectionAccess();
  const canViewAnalytics =
    isSuperadmin || isSuperAdmin(user) || isAdminRole(user?.role) || hasPermission('report:view');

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
          element={canViewAnalytics ? <AnalyticsModule /> : <Navigate to="/" replace />}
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRouter;
