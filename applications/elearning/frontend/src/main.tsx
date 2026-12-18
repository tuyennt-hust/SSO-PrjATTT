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
        setDataError(err instanceof Error ? err.message : 'Không tải được dữ liệu học tập.');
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

  return (
    <ThemeProvider appId="elearning" syncDocumentAttribute>
      <AppShell
        appId="elearning"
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
          title={state !== 'authenticated' ? 'Học phần'
            : activeNav === 'materials' ? 'Tài liệu học tập'
            : activeNav === 'assignments' ? 'Bài tập'
            : activeNav === 'teacher' ? 'Khu vực giảng viên' : 'Học phần của tôi'}
          description={state === 'unauthenticated' ? 'Danh sách học phần mẫu.' : undefined}
        />

        {state === 'loading' ? (
          <Card title="Đang tải…">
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
            <div className="hust-course-list">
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
              <ErrorState title="Không tải được dữ liệu học tập" description={dataError} />
            ) : null}

            {!dataLoading && !dataError && activeNav === 'courses' ? (
              courses.length === 0 ? (
                <EmptyState title="Chưa có học phần" />
              ) : (
                <div className="hust-course-list">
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
              <Card title="Tài liệu theo học phần">
                <Table
                  caption="Bài giảng và tài liệu"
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
              <Card title="Hạn nộp và trạng thái">
                <Table
                  caption="Danh sách bài tập"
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
                  requiredRole="Giảng viên hoặc quản trị viên"
                  description="Chỉ giảng viên và quản trị viên có quyền truy cập khu vực này."
                  onBack={() => setActiveNav('courses')}
                />
              ) : teacherData ? (
                <Card title="Công việc giảng dạy">
                  <div style={{ display: 'grid', gap: '8px', fontSize: 'var(--hust-text-sm)' }}>
                    <div><strong>Đơn vị:</strong> {teacherData.department}</div>
                    <div><strong>Số học phần phụ trách:</strong> {teacherData.managedCourses}</div>
                    <div><strong>Bài nộp chờ chấm:</strong> {teacherData.pendingSubmissions}</div>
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
      <ElearningApp />
    </ToastProvider>
  </React.StrictMode>,
);
