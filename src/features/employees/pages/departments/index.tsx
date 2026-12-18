import { Routes, Route } from 'react-router-dom';
import { lazyWithRetry } from '@/utils/lazyWithRetry';

const DepartmentsListPage = lazyWithRetry(() => import('./DepartmentsListPage'));
const DeptHeadDashboard = lazyWithRetry(() => import('./DeptHeadDashboard'));

export default function DepartmentsModule() {
  return (
    <Routes>
      <Route path="/" element={<DepartmentsListPage />} />
      <Route path="/:deptId" element={<DeptHeadDashboard />} />
    </Routes>
  );
}
