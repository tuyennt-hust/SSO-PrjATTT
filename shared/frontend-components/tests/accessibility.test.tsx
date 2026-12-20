import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from '../src';
import { ShowcaseApp } from '../src/showcase/ShowcaseApp';
import { APP_IDENTITIES, type AppIdentityId } from '../src/themes/appIdentities';
import { AppShell } from '../src/components/layout/AppShell';
import { PageHeader } from '../src/components/layout/PageHeader';
import { LoginAction } from '../src/components/auth/LoginAction';

describe('Accessibility (axe-core) & App Identity Parity', () => {
  it('passes axe-core checks on ShowcaseApp without critical or serious violations', async () => {
    const { container } = render(
      <ToastProvider autoDismissMs={0}>
        <ShowcaseApp />
      </ToastProvider>,
    );

    const results = await axe.run(container, {
      rules: {
        // jsdom does not compute stylesheet contrast pixels; we verify contrast statically and in headless browser
        'color-contrast': { enabled: false },
      },
    });

    const criticalOrSerious = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(criticalOrSerious).toEqual([]);
  }, 15000);

  it.each(Object.keys(APP_IDENTITIES) as AppIdentityId[])(
    'renders independent AppShell identity for %s with the appropriate branding',
    (appId) => {
      render(
        <AppShell appId={appId}>
          <PageHeader
            title={APP_IDENTITIES[appId].name}
            description={APP_IDENTITIES[appId].subtitle}
            actions={<LoginAction href="/login" />}
          />
        </AppShell>,
      );

      expect(screen.getByRole('heading', { level: 1, name: APP_IDENTITIES[appId].name })).toBeInTheDocument();
      const banner = screen.queryByRole('region', { name: 'Thông báo môi trường mô phỏng' });
      if (appId === 'sso-visualizer') {
        expect(banner).toHaveTextContent('HUST SSO Lab');
        expect(banner).toHaveTextContent(APP_IDENTITIES[appId].origin);
      } else {
        expect(banner).toBeNull();
        expect(screen.queryByText(/HUST/i)).toBeNull();
      }
    },
  );
});
