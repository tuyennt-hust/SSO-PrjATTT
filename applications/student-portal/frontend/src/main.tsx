import React, { useCallback, useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import {
  AppShell,
  Badge,
  BffHttpError,
  Card,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  IdpUnavailableState,
  LocalLogoutAction,
  LoginAction,
  PageHeader,
  SessionExpiredState,
  SessionStatusBadge,
  SignedInUserSummary,
  Skeleton,
  SsoLogoutAction,
  SYNTHETIC_GRADES,
  SYNTHETIC_SCHEDULE,
  Table,
  ThemeProvider,
  ToastProvider,
  useBffSession,
  bffGet,
  type SyntheticGradeRow,
  type SyntheticScheduleSlot,
} from '@hust-sso/ui';

interface StudentProfileDto {
  studentId: string;
  fullName: string;
  email: string;
  faculty: string;
  program: string;
  cpa: number;
  earnedCredits: number;
  totalCredits: number;
  semester: string;
}

interface AccountDto {
  username: string;
  displayName: string;
  role: string;
  roles: string[];
  appOrigin: string;
}

export function StudentPortalApp() {
  const [activeNav, setActiveNav] = useState('overview');
  const [sloDialogOpen, setSloDialogOpen] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [sectionForbiddenRole, setSectionForbiddenRole] = useState<string | null>(null);
  const [profile, setProfile] = useState<StudentProfileDto | null>(null);
  const [grades, setGrades] = useState<SyntheticGradeRow[]>([]);
  const [schedule, setSchedule] = useState<SyntheticScheduleSlot[]>([]);
  const [account, setAccount] = useState<AccountDto | null>(null);

  const {
    state,
    sessionStatus,
    session,
    error,
    isBusy,
    refreshSession,
    reportHttpStatus,
    login,
    localLogout,
    ssoLogout,
  } = useBffSession();

  const loadStudentData = useCallback(async () => {
    if (state !== 'authenticated') {
      return;
    }
    setDataLoading(true);
    setDataError(null);
    setSectionForbiddenRole(null);

    try {
      const accountRes = await bffGet<AccountDto>('/api/account');
      setAccount(accountRes);

      if (session?.role === 'STUDENT' || activeNav === 'grades' || activeNav === 'schedule') {
        try {
          const [profileRes, gradesRes, scheduleRes] = await Promise.all([
            bffGet<StudentProfileDto>('/api/profile'),
            bffGet<SyntheticGradeRow[]>('/api/grades'),
            bffGet<SyntheticScheduleSlot[]>('/api/schedule'),
          ]);
          setProfile(profileRes);
          setGrades(gradesRes);
          setSchedule(scheduleRes);
        } catch (innerErr) {
          if (innerErr instanceof BffHttpError && innerErr.status === 403) {
            if (activeNav === 'grades' || activeNav === 'schedule') {
              setSectionForbiddenRole(innerErr.requiredRole ?? 'STUDENT');
            }
          } else {
            throw innerErr;
          }
        }
      }
    } catch (err) {
      if (err instanceof BffHttpError) {
        if (err.status === 401 || err.status === 502 || err.status === 503 || err.status === 504) {
          reportHttpStatus(err.status, err.message, err.requiredRole);
          return;
        }
        if (err.status === 403) {
          setSectionForbiddenRole(err.requiredRole ?? 'STUDENT');
          return;
        }
        setDataError(err.message);
      } else {
        setDataError(err instanceof Error ? err.message : 'Không thể tải dữ liệu học vụ.');
      }
    } finally {
      setDataLoading(false);
    }
  }, [activeNav, reportHttpStatus, session?.role, state]);

  useEffect(() => {
    if (state === 'authenticated') {
      void loadStudentData();
    } else {
      setProfile(null);
      setGrades([]);
      setSchedule([]);
      setAccount(null);
      setSectionForbiddenRole(null);
    }
  }, [loadStudentData, state]);

  return (
    <ThemeProvider appId="student-portal" syncDocumentAttribute>
      <AppShell
        appId="student-portal"
        activeNavId={activeNav}
        showSidebar={state === 'authenticated'}
        onSelectNav={(id) => setActiveNav(id)}
        headerRight={
          state === 'authenticated' && session?.user ? (
            <SignedInUserSummary
              displayName={session.user.displayName}
              username={session.user.username}
              userRole={session.user.role}
              sessionStatus={sessionStatus}
              actions={
                <div className="hust-auth-actions">
                  <LocalLogoutAction
                    loading={isBusy}
                    onLocalLogout={() => void localLogout()}
                  />
                  <SsoLogoutAction
                    loading={isBusy}
                    onSsoLogout={() => setSloDialogOpen(true)}
                  />
                </div>
              }
            />
          ) : (
            <div className="hust-auth-actions">
              <SessionStatusBadge status={sessionStatus} />
              <LoginAction size="sm" onLogin={() => login()} />
            </div>
          )
        }
      >
        <PageHeader
          title={state !== 'authenticated' ? 'Tổng quan học vụ'
            : activeNav === 'schedule' ? 'Thời khóa biểu'
            : activeNav === 'grades' ? 'Kết quả học tập'
            : activeNav === 'account' ? 'Hồ sơ và tài khoản' : 'Tổng quan học vụ'}
          description={activeNav === 'overview' ? 'Theo dõi lịch học và kết quả trong kỳ.' : undefined}
        />

        {state === 'loading' ? (
          <Card title="Đang kiểm tra phiên làm việc">
            <Skeleton height="20px" width="45%" />
            <Skeleton lines={3} height="14px" />
          </Card>
        ) : null}

        {state === 'expired' ? (
          <SessionExpiredState
            description={error?.message}
            onLogin={() => login()}
          />
        ) : null}

        {state === 'idp_unavailable' ? (
          <IdpUnavailableState
            description={error?.message}
            onRetry={() => void refreshSession()}
          />
        ) : null}

        {state === 'forbidden' ? (
          <ForbiddenState
            requiredRole={error?.requiredRole}
            description={error?.message}
            onBack={() => {
              setActiveNav('account');
              void refreshSession();
            }}
          />
        ) : null}

        {state === 'unauthenticated' ? (
          <>
            <Card title="Thời khóa biểu mẫu">
              <Table
                caption="Dữ liệu mẫu giả lập trước khi xác thực"
                rows={SYNTHETIC_SCHEDULE}
                getRowKey={(row) => `${row.day}-${row.courseCode}`}
                columns={[
                  { key: 'day', header: 'Thứ', render: (r) => r.day },
                  { key: 'time', header: 'Giờ', render: (r) => <span className="hust-mono">{r.timeRange}</span> },
                  { key: 'code', header: 'Mã HP', render: (r) => <span className="hust-mono">{r.courseCode}</span> },
                  { key: 'title', header: 'Học phần', render: (r) => r.courseTitle },
                ]}
              />
            </Card>
            <Card title="Bảng điểm mẫu">
              <Table
                caption="Dữ liệu mẫu giả lập trước khi xác thực"
                rows={SYNTHETIC_GRADES}
                getRowKey={(row) => row.code}
                columns={[
                  { key: 'code', header: 'Mã HP', render: (r) => <span className="hust-mono">{r.code}</span> },
                  { key: 'title', header: 'Tên học phần', render: (r) => r.titleVi },
                  { key: 'letter', header: 'Điểm chữ', render: (r) => <Badge tone="accent">{r.letterSynthetic}</Badge> },
                ]}
              />
            </Card>
          </>
        ) : null}

        {state === 'authenticated' ? (
          <>
            {dataLoading ? (
              <Card title="Đang tải dữ liệu học vụ…">
                <Skeleton lines={4} height="14px" />
              </Card>
            ) : null}

            {dataError ? (
              <ErrorState
                title="Không tải được dữ liệu học vụ"
                description={dataError}
              />
            ) : null}

            {sectionForbiddenRole ? (
              <ForbiddenState
                requiredRole={sectionForbiddenRole}
                onBack={() => setActiveNav('account')}
              />
            ) : null}

            {!dataLoading && !dataError && !sectionForbiddenRole ? (
              <>
                {profile && (activeNav === 'overview' || activeNav === 'account') ? (
                  <dl className="hust-academic-record" aria-label="Hồ sơ học vụ">
                    <div><dt>Điểm tích lũy (CPA)</dt><dd>{profile.cpa.toFixed(2)}</dd></div>
                    <div><dt>Tín chỉ tích lũy</dt><dd>{profile.earnedCredits} / {profile.totalCredits}</dd></div>
                    <div><dt>Kỳ học</dt><dd>{profile.semester}</dd></div>
                    {activeNav === 'account' ? (
                      <>
                        <div><dt>Mã sinh viên</dt><dd>{profile.studentId}</dd></div>
                        <div><dt>Chương trình</dt><dd>{profile.program}</dd></div>
                        <div><dt>Đơn vị</dt><dd>{profile.faculty}</dd></div>
                      </>
                    ) : null}
                  </dl>
                ) : null}

                {activeNav === 'account' && account ? (
                  <Card title="Thông tin tài khoản">
                    <div style={{ display: 'grid', gap: '6px', fontSize: 'var(--hust-text-sm)' }}>
                      <div><strong>Tên hiển thị:</strong> {account.displayName}</div>
                      <div><strong>Tên đăng nhập:</strong> <span className="hust-mono">{account.username}</span></div>
                      <div><strong>Vai trò:</strong> <span className="hust-mono">{account.roles.join(', ')}</span></div>
                    </div>
                  </Card>
                ) : null}

                {(activeNav === 'overview' || activeNav === 'schedule') && profile ? (
                  <Card title="Lịch trong kỳ">
                    {schedule.length === 0 ? (
                      <EmptyState title="Chưa có lịch học" description="Không có học phần nào trong kỳ giả lập." />
                    ) : (
                      <Table
                        caption="Thời khóa biểu"
                        rows={schedule}
                        getRowKey={(row) => `${row.day}-${row.courseCode}`}
                        columns={[
                          { key: 'day', header: 'Thứ', render: (r) => r.day },
                          { key: 'time', header: 'Giờ', render: (r) => <span className="hust-mono">{r.timeRange}</span> },
                          { key: 'code', header: 'Mã HP', render: (r) => <span className="hust-mono">{r.courseCode}</span> },
                          { key: 'title', header: 'Học phần', render: (r) => r.courseTitle },
                          { key: 'room', header: 'Phòng', render: (r) => r.roomSynthetic },
                        ]}
                      />
                    )}
                  </Card>
                ) : null}

                {(activeNav === 'overview' || activeNav === 'grades') && profile ? (
                  <Card title="Điểm theo học phần">
                    {grades.length === 0 ? (
                      <EmptyState title="Chưa có điểm học phần" />
                    ) : (
                      <Table
                        caption="Kết quả học tập"
                        rows={grades}
                        getRowKey={(row) => row.code}
                        columns={[
                          { key: 'code', header: 'Mã HP', render: (r) => <span className="hust-mono">{r.code}</span> },
                          { key: 'title', header: 'Tên học phần', render: (r) => r.titleVi },
                          { key: 'credits', header: 'TC', align: 'right', numeric: true, render: (r) => r.credits },
                          { key: 'mid', header: 'Giữa kỳ', align: 'right', numeric: true, render: (r) => r.midtermSynthetic.toFixed(1) },
                          { key: 'final', header: 'Cuối kỳ', align: 'right', numeric: true, render: (r) => r.finalSynthetic.toFixed(1) },
                          { key: 'letter', header: 'Điểm chữ', render: (r) => <Badge tone="accent">{r.letterSynthetic}</Badge> },
                        ]}
                      />
                    )}
                  </Card>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}

        <ConfirmationDialog
          open={sloDialogOpen}
          onCancel={() => setSloDialogOpen(false)}
          onConfirm={() => {
            setSloDialogOpen(false);
            void ssoLogout();
          }}
          title="Đăng xuất toàn hệ thống?"
          description="Thao tác này kết thúc phiên ở cả ba cổng học thuật."
          confirmLabel="Đăng xuất toàn hệ thống"
          confirmVariant="danger"
          loading={isBusy}
        />
      </AppShell>
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <StudentPortalApp />
    </ToastProvider>
  </React.StrictMode>,
);
