import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import MouseGlow from './components/ui/composed/MouseGlow.tsx';
import './index.css';
import { AppProviders } from './providers';
import { attemptChunkRecoveryReload } from './utils/lazyWithRetry';

window.addEventListener('vite:preloadError', (event) => {
  if (attemptChunkRecoveryReload()) {
    event.preventDefault();
  }
});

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
