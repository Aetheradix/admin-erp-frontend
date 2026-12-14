import type { ReactNode } from 'react';
import { AntdProvider } from './AntdProvider';
import { AuthProvider } from './AuthProvider';
import { ReduxProvider } from './ReduxProvider';
import { I18nProvider } from '@/i18n/I18nProvider';

export const AppProviders = ({ children }: { children: ReactNode }) => {
  return (
    <ReduxProvider>
      <I18nProvider>
        <AntdProvider>
          <AuthProvider>{children}</AuthProvider>
        </AntdProvider>
      </I18nProvider>
    </ReduxProvider>
  );
};
