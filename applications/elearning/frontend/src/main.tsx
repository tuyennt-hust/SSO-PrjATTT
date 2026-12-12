import React, { useCallback, useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import {
  Alert,
  AppShell,
  Badge,
  BffHttpError,
  Breadcrumb,
  Card,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  ForbiddenState,
  HUST_COURSE_FIXTURES,
  IdpUnavailableState,
  LocalLogoutAction,
  LoginAction,
  PageHeader,
  SessionExpiredState,
  SessionStatusBadge,
  SignedInUserSummary,
  Skeleton,
  SsoLogoutAction,
  Table,
  ThemeProvider,
  ToastProvider,
  useBffSession,
  useToast,
  bffGet,
  type SyntheticCourse,
} from '@hust-sso/ui';

interface MaterialDto {
  id: string;
  courseCode: string;
  title: string;
  kind: string;
  updatedAt: string;
}

interface AssignmentDto {
  id: string;
  courseCode: string;
  title: string;
  dueLabel: string;
  statusLabel: string;
}

interface TeacherConsoleDto {
  department: string;
  managedCourses: number;
  pendingSubmissions: number;
  note: string;
}

export function ElearningApp() {
  const [activeNav, setActiveNav] = useState('courses');
  const [sloDialogOpen, setSloDialogOpen] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [teacherForbidden, setTeacherForbidden] = useState(false);

  const [courses, setCourses] = useState<SyntheticCourse[]>([]);
  const [materials, setMaterials] = useState<MaterialDto[]>([]);
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [teacherData, setTeacherData] = useState<TeacherConsoleDto | null>(null);

  const { pushToast } = useToast();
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

  const loadElearningData = useCallback(async () => {
    if (state !== 'authenticated') {
      return;
    }
    setDataLoading(true);
    setDataError(null);
    setTeacherForbidden(false);

    try {
      const [coursesRes, materialsRes, assignmentsRes] = await Promise.all([
        bffGet<SyntheticCourse[]>('/api/courses'),
        bffGet<MaterialDto[]>('/api/materials'),
        bffGet<AssignmentDto[]>('/api/assignments'),
      ]);
      setCourses(coursesRes);
      setMaterials(materialsRes);
      setAssignments(assignmentsRes);

      if (activeNav === 'teacher') {
        try {
          const teacherRes = await bffGet<TeacherConsoleDto>('/api/teacher');
          setTeacherData(teacherRes);
        } catch (teacherErr) {
          if (teacherErr instanceof BffHttpError && teacherErr.status === 403) {
            setTeacherData(null);
            setTeacherForbidden(true);
          } else {
            throw teacherErr;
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
          setTeacherForbidden(true);
          return;
        }
        setDataError(err.message);
      } else {
        setDataError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu E-Learning.');
      }
    } finally {
      setDataLoading(false);
    }
  }, [activeNav, reportHttpStatus, state]);

  useEffect(() => {
    if (state === 'authenticated') {
      void loadElearningData();
    } else {
      setCourses([]);
      setMaterials([]);
      setAssignments([]);
      setTeacherData(null);
      setTeacherForbidden(false);
    }
  }, [loadElearningData, state]);

  const handleLocalLogout = async () => {
    await localLogout();
    pushToast({
      tone: 'info',
      title: 'Đã đăng xuất E-Learning',
      description: 'Phiên cục bộ E-Learning đã hủy; phiên Keycloak vẫn giữ theo chính sách lab.',
    });
  };

  return (
    <ThemeProvider appId="elearning" syncDocumentAttribute>
      <AppShell
        appId="elearning"
        activeNavId={activeNav}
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
                    onLocalLogout={() => void handleLocalLogout()}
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
          breadcrumb={
            <Breadcrumb
              items={[
                { label: 'E-Learning' },
                { label: activeNav },
              ]}
            />
          }
          title="Hệ thống Học tập Trực tuyến (E-Learning)"
          description="Học phần, tài liệu bài giảng, bài tập và khu vực giảng viên theo phân quyền RBAC."
          actions={<Badge tone="accent">Origin: elearning.hust-sso.test</Badge>}
        />

        {state === 'loading' ? (
          <Card title="Đang kiểm tra phiên E-Learning…">
            <Skeleton lines={3} height="14px" />
          </Card>
        ) : null}

        {state === 'expired' ? (
          <SessionExpiredState description={error?.message} onLogin={() => login()} />
        ) : null}

        {state === 'idp_unavailable' ? (
          <IdpUnavailableState description={error?.message} onRetry={() => void refreshSession()} />
        ) : null}

        {state === 'unauthenticated' ? (
          <>
            <Alert
              tone="info"
              title="Chưa đăng nhập phiên E-Learning"
              action={<LoginAction size="sm" onLogin={() => login()} />}
            >
              Nếu bạn đã đăng nhập Student Portal trước đó, nhấn Đăng nhập qua SSO để trải nghiệm tạo phiên không cần nhập lại mật khẩu.
            </Alert>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '12px',
              }}
            >
              {HUST_COURSE_FIXTURES.slice(0, 4).map((course) => (
                <Card
                  key={course.code}
                  title={`${course.code} · ${course.titleVi}`}
                  description={`${course.syntheticInstructor} · Mẫu xem trước`}
                  headerAction={<Badge tone="accent">{course.credits} TC</Badge>}
                >
                  <div style={{ fontSize: 'var(--hust-text-xs)', color: 'var(--hust-text-muted)' }}>
                    {course.nextDeadlineLabel}
                  </div>
                </Card>
              ))}
            </div>
          </>
        ) : null}

        {state === 'authenticated' ? (
          <>
            {dataLoading ? (
              <Card title="Đang tải dữ liệu học phần…">
                <Skeleton lines={4} height="14px" />
              </Card>
            ) : null}

            {dataError ? (
              <ErrorState title="Lỗi tải dữ liệu E-Learning" description={dataError} />
            ) : null}

            {!dataLoading && !dataError && activeNav === 'courses' ? (
              courses.length === 0 ? (
                <EmptyState title="Chưa có học phần" />
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: '12px',
                  }}
                >
                  {courses.map((course) => (
                    <Card
                      key={course.code}
                      title={`${course.code} · ${course.titleVi}`}
                      description={`${course.syntheticInstructor} · ${course.semester}`}
                      headerAction={<Badge tone="accent">{course.credits} TC</Badge>}
                    >
                      <div style={{ fontSize: 'var(--hust-text-xs)', color: 'var(--hust-text-secondary)' }}>
                        Tiến độ giả lập:{' '}
                        <strong className="hust-tabular-nums">{course.syntheticProgressPct}%</strong>
                      </div>
                      <div style={{ fontSize: 'var(--hust-text-xs)', color: 'var(--hust-text-muted)' }}>
                        {course.nextDeadlineLabel}
                      </div>
                    </Card>
                  ))}
                </div>
              )
            ) : null}

            {!dataLoading && !dataError && activeNav === 'materials' ? (
              <Card title="Tài liệu học tập (/api/materials)">
                <Table
                  caption="Danh sách bài giảng và tài liệu từ E-Learning BFF"
                  rows={materials}
                  getRowKey={(m) => m.id}
                  columns={[
                    { key: 'code', header: 'Mã HP', render: (m) => <span className="hust-mono">{m.courseCode}</span> },
                    { key: 'title', header: 'Tài liệu', render: (m) => m.title },
                    { key: 'kind', header: 'Định dạng', render: (m) => <Badge tone="neutral">{m.kind}</Badge> },
                    { key: 'updated', header: 'Cập nhật', render: (m) => m.updatedAt },
                  ]}
                />
              </Card>
            ) : null}

            {!dataLoading && !dataError && activeNav === 'assignments' ? (
              <Card title="Bài tập & Nộp bài (/api/assignments)">
                <Table
                  caption="Danh sách bài tập từ E-Learning BFF"
                  rows={assignments}
                  getRowKey={(a) => a.id}
                  columns={[
                    { key: 'code', header: 'Mã HP', render: (a) => <span className="hust-mono">{a.courseCode}</span> },
                    { key: 'title', header: 'Bài tập', render: (a) => a.title },
                    { key: 'due', header: 'Hạn nộp', render: (a) => a.dueLabel },
                    { key: 'status', header: 'Trạng thái', render: (a) => <Badge tone="info">{a.statusLabel}</Badge> },
                  ]}
                />
              </Card>
            ) : null}

            {!dataLoading && !dataError && activeNav === 'teacher' ? (
              teacherForbidden ? (
                <ForbiddenState
                  requiredRole="TEACHER hoặc ADMIN"
                  description="Endpoint /api/teacher bị từ chối với HTTP 403 bởi backend RBAC khi đăng nhập bằng vai trò STUDENT."
                  onBack={() => setActiveNav('courses')}
                />
              ) : teacherData ? (
                <Card title="Khu vực Giảng viên (/api/teacher)">
                  <div style={{ display: 'grid', gap: '8px', fontSize: 'var(--hust-text-sm)' }}>
                    <div><strong>Đơn vị:</strong> {teacherData.department}</div>
                    <div><strong>Số học phần phụ trách:</strong> {teacherData.managedCourses}</div>
                    <div><strong>Bài nộp chờ chấm (GL):</strong> {teacherData.pendingSubmissions}</div>
                    <div>{teacherData.note}</div>
                  </div>
                </Card>
              ) : null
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
          title="Xác nhận đăng xuất toàn hệ thống (Single Logout)"
          description="Thao tác này hủy phiên E-Learning và điều hướng tới Keycloak kết thúc phiên SSO cho toàn bộ RP tham gia."
          confirmLabel="Đăng xuất SSO"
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
      <ElearningApp />
    </ToastProvider>
  </React.StrictMode>,
);
