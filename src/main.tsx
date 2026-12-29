import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import MouseGlow from './shared/components/ui/composed/MouseGlow.tsx';
import './index.css';
import { AppProviders } from './app/providers/AppProviders';
import { startPermissionStorageSync } from './infrastructure/permissions/permissionStorage';

// Explicit bootstrap for infrastructure side effects (dev-only permission sync).
startPermissionStorageSync();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders>
        <MouseGlow />
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>
);
