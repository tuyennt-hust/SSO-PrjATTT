import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import {
  Alert,
  AppShell,
  Badge,
  Breadcrumb,
  Card,
  LoginAction,
  MetricCard,
  PageHeader,
  SessionStatusBadge,
  SYNTHETIC_GRADES,
  SYNTHETIC_SCHEDULE,
  SYNTHETIC_USERS,
  Table,
  ThemeProvider,
  ToastProvider,
} from '@hust-sso/ui';

export function StudentPortalShell() {
  const [activeNav, setActiveNav] = useState('overview');
  const student = SYNTHETIC_USERS.STUDENT;

  return (
    <ThemeProvider appId="student-portal" syncDocumentAttribute>
      <AppShell
        appId="student-portal"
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
                { label: 'Student Portal' },
                { label: 'Khung giao diện Phase 03A' },
              ]}
            />
          }
          title="Cổng thông tin Sinh viên (Student Portal)"
          description="Giao diện nền tảng (Task 03A) — Hiển thị cấu trúc hồ sơ, điểm và thời khóa biểu giả lập; tích hợp BFF ở Task 03B."
          actions={<Badge tone="accent">Origin: student.hust-sso.test</Badge>}
        />

        <Alert tone="info" title="Chưa kết nối BFF / OIDC trong Task 03A">
          Đây là build độc lập của Student Portal sử dụng gói @hust-sso/ui. Dữ liệu dưới đây là fixture giả lập ({student.displayName} · {student.syntheticId}).
        </Alert>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <MetricCard label="CPA giả lập" value="3.48" note="Hệ 4.0 (Mô phỏng)" />
          <MetricCard label="Tín chỉ tích lũy" value="96 / 132" note="Kỳ 2026.1 (Giả lập)" />
          <MetricCard label="Vai trò dự kiến" value="STUDENT" note={student.username} />
        </div>

        <Card title="Thời khóa biểu mẫu (Giả lập)">
          <Table
            caption="Lịch học giả lập cho kiểm tra bố cục Student Portal"
            rows={SYNTHETIC_SCHEDULE}
            getRowKey={(row) => `${row.day}-${row.courseCode}`}
            columns={[
              { key: 'day', header: 'Thứ', render: (r) => r.day },
              { key: 'time', header: 'Giờ', render: (r) => <span className="hust-mono">{r.timeRange}</span> },
              { key: 'code', header: 'Mã HP', render: (r) => <span className="hust-mono">{r.courseCode}</span> },
              { key: 'title', header: 'Học phần', render: (r) => r.courseTitle },
              { key: 'room', header: 'Phòng', render: (r) => r.roomSynthetic },
            ]}
          />
        </Card>

        <Card title="Bảng điểm học phần mẫu (Giả lập)">
          <Table
            caption="Kết quả học tập giả lập (Mã học phần công khai HUST)"
            rows={SYNTHETIC_GRADES}
            getRowKey={(row) => row.code}
            columns={[
              { key: 'code', header: 'Mã HP', render: (r) => <span className="hust-mono">{r.code}</span> },
              { key: 'title', header: 'Tên học phần', render: (r) => r.titleVi },
              { key: 'credits', header: 'TC', align: 'right', numeric: true, render: (r) => r.credits },
              { key: 'final', header: 'Cuối kỳ (GL)', align: 'right', numeric: true, render: (r) => r.finalSynthetic.toFixed(1) },
              { key: 'letter', header: 'Chữ', render: (r) => <Badge tone="accent">{r.letterSynthetic}</Badge> },
            ]}
          />
        </Card>
      </AppShell>
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <StudentPortalShell />
    </ToastProvider>
  </React.StrictMode>,
);
