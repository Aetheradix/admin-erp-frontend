import type { ReactNode } from 'react';
import { usePermission } from '@/features/permissions';
import { Forbidden403Page } from '@/shared/components/feedback/Forbidden403Page';

interface ProtectedRouteProps {
  permission: string | string[];
  children: ReactNode;
}

export const ProtectedRoute = ({ permission, children }: ProtectedRouteProps) => {
  const { hasPermission, hasAnyPermission, isSuperadmin } = usePermission();

  if (isSuperadmin) {
    return <>{children}</>;
  }

  const isAllowed = Array.isArray(permission)
    ? hasAnyPermission(permission)
    : hasPermission(permission);

  if (!isAllowed) {
    return <Forbidden403Page />;
  }

  return <>{children}</>;
};

export const RoutePermissionGuard = ProtectedRoute;
export default ProtectedRoute;
