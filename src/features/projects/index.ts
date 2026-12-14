export * from './api/projectApiSlice';
export { taskSlice, useGetDashboardTasksQuery } from './api/taskSlice';
export { SmartTaskCreateModal } from './pages/modals/SmartTaskCreateModal';

// Pages
export { default as ProjectsModule } from './pages/index';
export { ProjectsListPage } from './pages/ProjectsListPage';
export { ProjectDetailPage } from './pages/ProjectDetailPage';
export { default as ApprovalsPage } from './pages/ApprovalsPage';
export { default as MyTimePage } from './pages/MyTimePage';
export { default as ProjectMonitoringDashboard } from './pages/ProjectMonitoringDashboard';
export { default as DocTemplatesPage } from './pages/DocTemplatesPage';
