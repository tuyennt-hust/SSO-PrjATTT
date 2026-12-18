import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/global.css';
import { ToastProvider } from '../components/feedback/Toast';
import { ShowcaseApp } from './ShowcaseApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <ShowcaseApp />
    </ToastProvider>
  </React.StrictMode>,
);
