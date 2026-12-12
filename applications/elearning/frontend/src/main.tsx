import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import {
  Alert,
  AppShell,
  Badge,
  Breadcrumb,
  Card,
  ForbiddenState,
  HUST_COURSE_FIXTURES,
  LoginAction,
  PageHeader,
  SessionStatusBadge,
  ThemeProvider,
  ToastProvider,
} from '@hust-sso/ui';

export function ElearningShell() {
  const [activeNav, setActiveNav] = useState('courses');

  return (
    <ThemeProvider appId="elearning" syncDocumentAttribute>
      <AppShell
        appId="elearning"
        activeNavId={activeNav}
        onSelectNav={(id) => setActiveNav(id)}
        headerRight={
          <div className="hust-auth-actions">
            <SessionStatusBadge status="inactive" />
            <LoginAction size="sm" onLogin={() => undefined} />
          </div>
        }
      >
        <PageHeader
          breadcrumb={
            <Breadcrumb
              items={[
                { label: 'E-Learning' },
                { label: 'Khung giao diện Phase 03A' },
              ]}
            />
          }
          title="Hệ thống Học tập Trực tuyến (E-Learning)"
          description="Giao diện theo học phần (Waseda-inspired) — Task 03A dùng dữ liệu giả lập và chờ tích hợp BFF ở Task 03B."
          actions={<Badge tone="accent">Origin: elearning.hust-sso.test</Badge>}
        />

        <Alert tone="info" title="Chưa kết nối BFF / OIDC trong Task 03A">
          Các thẻ học phần sử dụng mã học phần công khai của HUST kết hợp tiến độ và giảng viên giả lập.
        </Alert>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          {HUST_COURSE_FIXTURES.slice(0, 6).map((course) => (
            <Card
              key={course.code}
              title={`${course.code} · ${course.titleVi}`}
              description={`${course.syntheticInstructor} · ${course.semester}`}
              headerAction={<Badge tone="accent">{course.credits} TC</Badge>}
            >
              <div style={{ fontSize: 'var(--hust-text-xs)', color: 'var(--hust-text-secondary)' }}>
                Tiến độ giả lập: <strong className="hust-tabular-nums">{course.syntheticProgressPct}%</strong>
              </div>
              <div style={{ fontSize: 'var(--hust-text-xs)', color: 'var(--hust-text-muted)' }}>
                {course.nextDeadlineLabel}
              </div>
            </Card>
          ))}
        </div>

        {activeNav === 'teacher' ? (
          <ForbiddenState requiredRole="TEACHER hoặc ADMIN" />
        ) : null}
      </AppShell>
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <ElearningShell />
    </ToastProvider>
  </React.StrictMode>,
);
