import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useSectionAccess } from '@/hooks/useSectionAccess';

const BlogsModule = lazy(() => import('@/pages/blogs'));
const Dashboard = lazy(() => import('@/pages/dashboard/Dashboard'));
const EventsModule = lazy(() => import('@/pages/events'));
const GalleryModule = lazy(() => import('@/pages/gallery'));
const CareersModule = lazy(() => import('@/pages/careers'));
const StaffModule = lazy(() => import('@/pages/staff'));
const CheckInModule = lazy(() => import('@/pages/checkin'));
const AttendanceModule = lazy(() => import('@/pages/calendar'));
const FinanceModule = lazy(() => import('@/pages/finance'));
const GrievanceModule = lazy(() => import('@/pages/grievances'));
const AnalyticsModule = lazy(() => import('@/pages/analytics'));
const GuestPassModule = lazy(() => import('@/pages/guest-pass'));
const RulebookModule = lazy(() => import('@/pages/rulebook'));
const SettingsModule = lazy(() => import('@/pages/settings'));
const Profile = lazy(() => import('@/pages/profile'));
const BenefitsPerksModule = lazy(() => import('@/pages/benefits/pages/index'));
// New Modules
const OrganizationModule = lazy(() => import('@/pages/organization'));
const TeamsModule = lazy(() => import('@/pages/teams'));
const UsersModule = lazy(() => import('@/pages/users'));
const TasksModule = lazy(() => import('@/pages/tasks'));
const ProjectsModule = lazy(() => import('@/pages/projects'));
const DepartmentsModule = lazy(() => import('@/pages/departments'));
const InventoryModule = lazy(() => import('@/pages/inventory'));
const ResourceBookingModule = lazy(() => import('@/pages/resourcebooking'));
const Forbidden403Page = lazy(() => import('@/components/error/Forbidden403Page'));
const ChannelsModule = lazy(() => import('@/pages/channels'));
const EmployeeProfileModule = lazy(() => import('@/pages/employee-profile'));
const HiringTeamModule = lazy(() => import('@/pages/hiring-team'));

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

  // Feature-section access resolved once per user (see docs/CLEAN_ARCHITECTURE.md).
  const allowedMap = useSectionAccess();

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
