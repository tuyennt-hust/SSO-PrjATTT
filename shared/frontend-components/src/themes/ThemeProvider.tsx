import React, { createContext, useContext, useEffect } from 'react';
import {
  APP_IDENTITIES,
  type AppIdentityConfig,
  type AppIdentityId,
} from './appIdentities';

export interface ThemeContextValue {
  appId: AppIdentityId;
  identity: AppIdentityConfig;
}

const ThemeContext = createContext<ThemeContextValue>({
  appId: 'student-portal',
  identity: APP_IDENTITIES['student-portal'],
});

export interface ThemeProviderProps {
  appId: AppIdentityId;
  syncDocumentAttribute?: boolean;
  children: React.ReactNode;
}

export function ThemeProvider({
  appId,
  syncDocumentAttribute = false,
  children,
}: ThemeProviderProps) {
  const identity = APP_IDENTITIES[appId];

  useEffect(() => {
    if (!syncDocumentAttribute || typeof document === 'undefined') {
      return;
    }
    const previous = document.documentElement.getAttribute('data-app-id');
    document.documentElement.setAttribute('data-app-id', appId);
    return () => {
      if (previous) {
        document.documentElement.setAttribute('data-app-id', previous);
      } else {
        document.documentElement.removeAttribute('data-app-id');
      }
    };
  }, [appId, syncDocumentAttribute]);

  return (
    <ThemeContext.Provider value={{ appId, identity }}>
      <div className="hust-theme-root" data-app-id={appId}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
