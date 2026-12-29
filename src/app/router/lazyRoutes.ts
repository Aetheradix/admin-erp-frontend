import { lazyWithRetry } from '@/utils/lazyWithRetry';

export const BlogsModule = lazyWithRetry(() => import('@/features/operations/pages/blogs'));
export const Dashboard = lazyWithRetry(
  () => import('@/features/analytics/pages/dashboard/Dashboard')
);
export const EventsModule = lazyWithRetry(() => import('@/features/operations/pages/events'));
export const GalleryModule = lazyWithRetry(() => import('@/features/operations/pages/gallery'));
export const CareersModule = lazyWithRetry(() => import('@/features/hiring/pages/careers'));
export const StaffModule = lazyWithRetry(() => import('@/features/employees/pages/staff'));
export const CheckInModule = lazyWithRetry(() => import('@/features/attendance/pages/checkin'));
export const AttendanceModule = lazyWithRetry(() => import('@/features/attendance/pages/calendar'));
export const FinanceModule = lazyWithRetry(() => import('@/features/finance/pages'));
export const GrievanceModule = lazyWithRetry(
  () => import('@/features/operations/pages/grievances')
);
export const AnalyticsModule = lazyWithRetry(() => import('@/features/analytics/pages/analytics'));
export const GuestPassModule = lazyWithRetry(
  () => import('@/features/operations/pages/guest-pass')
);
export const RulebookModule = lazyWithRetry(() => import('@/features/operations/pages/rulebook'));
export const SettingsModule = lazyWithRetry(() => import('@/features/operations/pages/settings'));
export const Profile = lazyWithRetry(() => import('@/features/auth/pages/profile/Profile'));
export const BenefitsPerksModule = lazyWithRetry(
  () => import('@/features/operations/pages/benefits/pages/index')
);
// New Modules
export const OrganizationModule = lazyWithRetry(
  () => import('@/features/employees/pages/organization')
);
export const TeamsModule = lazyWithRetry(() => import('@/features/operations/pages/teams'));
export const UsersModule = lazyWithRetry(() => import('@/features/employees/pages/users'));
export const TasksModule = lazyWithRetry(() => import('@/features/operations/pages/tasks'));
export const ProjectsModule = lazyWithRetry(() => import('@/features/projects/pages'));
export const DepartmentsModule = lazyWithRetry(
  () => import('@/features/employees/pages/departments')
);
export const InventoryModule = lazyWithRetry(() => import('@/features/inventory/pages'));
export const ResourceBookingModule = lazyWithRetry(
  () => import('@/features/operations/pages/resourcebooking')
);
export const Forbidden403Page = lazyWithRetry(
  () => import('@/shared/components/feedback/Forbidden403Page')
);
export const ChannelsModule = lazyWithRetry(() => import('@/features/operations/pages/channels'));
export const EmployeeProfileModule = lazyWithRetry(
  () => import('@/features/employees/pages/employee-profile')
);
export const HiringTeamModule = lazyWithRetry(
  () => import('@/features/hiring/pages/hiring-team')
);
