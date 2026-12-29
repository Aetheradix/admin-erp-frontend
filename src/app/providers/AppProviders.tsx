import type { ReactNode } from 'react';
import { AntdProvider } from './AntdProvider';
import { AuthProvider } from './AuthProvider';
import { ReduxProvider } from './ReduxProvider';
import { I18nProvider } from '@/i18n/I18nProvider';
import { useAuth } from '@/features/auth';
import { PresenceProvider } from '@/features/presence';

const AuthenticatedPresence = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, user } = useAuth();
  return isAuthenticated && user?.id ? (
    <PresenceProvider key={user.id}>{children}</PresenceProvider>
  ) : children;
};

export const AppProviders = ({ children }: { children: ReactNode }) => {
  return (
    <ReduxProvider>
      <I18nProvider>
        <AntdProvider>
          <AuthProvider>
            <AuthenticatedPresence>{children}</AuthenticatedPresence>
          </AuthProvider>
        </AntdProvider>
      </I18nProvider>
    </ReduxProvider>
  );
};
