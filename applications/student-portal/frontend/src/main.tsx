import React from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import { BusinessPortal, ThemeProvider, ToastProvider } from '@hust-sso/ui';
import { Workspace } from './Workspace';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <ThemeProvider appId="student-portal" syncDocumentAttribute>
        <BusinessPortal appId="student-portal">{view => <Workspace {...view} />}</BusinessPortal>
      </ThemeProvider>
    </ToastProvider>
  </React.StrictMode>,
);
