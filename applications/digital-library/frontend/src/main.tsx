import React, { useCallback, useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import {
  Alert,
  AppShell,
  Badge,
  BffHttpError,
  Breadcrumb,
  Button,
  Card,
  ConfirmationDialog,
  Dialog,
  ErrorState,
  ForbiddenState,
  IdpUnavailableState,
  LocalLogoutAction,
  LoginAction,
  PageHeader,
  PUBLIC_LIBRARY_CATALOG,
  SearchInput,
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
  type PublicBookMetadata,
} from '@hust-sso/ui';

interface LibraryResourceDetail {
  id: string;
  title: string;
  accessTier: string;
  summary: string;
  referenceUrl: string;
}

export function DigitalLibraryApp() {
  const [activeNav, setActiveNav] = useState('catalog');
  const [query, setQuery] = useState('');
  const [sloDialogOpen, setSloDialogOpen] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [books, setBooks] = useState<PublicBookMetadata[]>([]);
  const [selectedResource, setSelectedResource] = useState<LibraryResourceDetail | null>(null);
  const [resourceForbiddenRole, setResourceForbiddenRole] = useState<string | null>(null);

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

  const fetchBooks = useCallback(
    async (searchText: string) => {
      if (state !== 'authenticated') {
        return;
      }
      setDataLoading(true);
      setDataError(null);
      try {
        const qs = searchText.trim()
          ? `?q=${encodeURIComponent(searchText.trim())}`
          : '';
        const list = await bffGet<PublicBookMetadata[]>(`/api/books${qs}`);
        setBooks(list);
      } catch (err) {
        if (err instanceof BffHttpError) {
          if (err.status === 401 || err.status === 502 || err.status === 503 || err.status === 504) {
            reportHttpStatus(err.status, err.message, err.requiredRole);
            return;
          }
          setDataError(err.message);
        } else {
          setDataError(err instanceof Error ? err.message : 'Lỗi tải danh mục sách.');
        }
      } finally {
        setDataLoading(false);
      }
    },
    [reportHttpStatus, state],
  );

  useEffect(() => {
    if (state === 'authenticated') {
      const handle = window.setTimeout(() => {
        void fetchBooks(query);
      }, 150);
      return () => window.clearTimeout(handle);
    }
    setBooks([]);
    setSelectedResource(null);
    setResourceForbiddenRole(null);
    return undefined;
  }, [fetchBooks, query, state]);

  const handleOpenResource = async (bookId: string) => {
    setResourceForbiddenRole(null);
    try {
      const detail = await bffGet<LibraryResourceDetail>(
        `/api/resources/${encodeURIComponent(bookId)}`,
      );
      setSelectedResource(detail);
    } catch (err) {
      if (err instanceof BffHttpError && err.status === 403) {
        setResourceForbiddenRole(err.requiredRole ?? 'TEACHER hoặc ADMIN');
        return;
      }
      if (err instanceof BffHttpError && (err.status === 401 || err.status >= 500)) {
        reportHttpStatus(err.status, err.message);
        return;
      }
      pushToast({
        tone: 'error',
        title: 'Không mở được tài nguyên',
        description: err instanceof Error ? err.message : 'Lỗi kết nối BFF.',
      });
    }
  };

  const handleLocalLogout = async () => {
    await localLogout();
    pushToast({
      tone: 'info',
      title: 'Đã đăng xuất Digital Library',
      description: 'Phiên cục bộ thư viện đã bị xóa.',
    });
  };

  return (
    <ThemeProvider appId="digital-library" syncDocumentAttribute>
      <AppShell
        appId="digital-library"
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
                { label: 'Digital Library' },
                { label: activeNav },
              ]}
            />
          }
          title="Thư viện số Học thuật (Digital Library)"
          description="Tra cứu danh mục tài liệu và kiểm chứng phân quyền tài nguyên theo vai trò."
          actions={<Badge tone="accent">Origin: library.hust-sso.test</Badge>}
        />

        {state === 'loading' ? (
          <Card title="Đang kiểm tra phiên Digital Library…">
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
              title="Chưa đăng nhập phiên Digital Library"
              action={<LoginAction size="sm" onLogin={() => login()} />}
            >
              Đăng nhập qua SSO để tra cứu API thật và kiểm tra quyền mở tài nguyên hạn chế.
            </Alert>
            <Card title="Danh mục xem trước (Mẫu chưa đăng nhập)">
              <Table
                caption="Danh mục công khai giả lập trước khi đăng nhập"
                rows={PUBLIC_LIBRARY_CATALOG}
                getRowKey={(b) => b.id}
                columns={[
                  { key: 'code', header: 'Mã HP', render: (b) => <span className="hust-mono">{b.courseCode}</span> },
                  { key: 'title', header: 'Nhan đề', render: (b) => b.title },
                  { key: 'authors', header: 'Tác giả', render: (b) => b.authors },
                ]}
              />
            </Card>
          </>
        ) : null}

        {state === 'authenticated' ? (
          <>
            {resourceForbiddenRole ? (
              <ForbiddenState
                requiredRole={resourceForbiddenRole}
                description={`Tài nguyên yêu cầu vai trò ${resourceForbiddenRole}. Backend Digital Library BFF đã từ chối yêu cầu với HTTP 403.`}
                onBack={() => setResourceForbiddenRole(null)}
              />
            ) : null}

            <Card title="Tra cứu tài liệu (/api/books)">
              <SearchInput
                value={query}
                onValueChange={setQuery}
                placeholder="Tìm theo nhan đề, tác giả hoặc mã học phần (vd: IT4015, OAuth)…"
                aria-label="Tìm kiếm tài liệu thư viện"
              />

              {dataLoading ? <Skeleton lines={4} height="14px" /> : null}
              {dataError ? (
                <ErrorState title="Lỗi tải danh mục" description={dataError} />
              ) : null}

              {!dataLoading && !dataError ? (
                <Table
                  caption="Danh mục từ Digital Library BFF"
                  rows={books}
                  getRowKey={(b) => b.id}
                  columns={[
                    { key: 'code', header: 'Mã HP', render: (b) => <span className="hust-mono">{b.courseCode}</span> },
                    { key: 'title', header: 'Nhan đề', render: (b) => b.title },
                    { key: 'authors', header: 'Tác giả', render: (b) => b.authors },
                    {
                      key: 'tier',
                      header: 'Bậc quyền',
                      render: (b) => (
                        <Badge
                          tone={
                            b.accessTier === 'PUBLIC_CATALOG'
                              ? 'success'
                              : b.accessTier === 'TEACHING_RESOURCE'
                                ? 'accent'
                                : 'warning'
                          }
                        >
                          {b.availabilityLabel}
                        </Badge>
                      ),
                    },
                    {
                      key: 'action',
                      header: 'Thao tác',
                      render: (b) => (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleOpenResource(b.id)}
                        >
                          Mở tài nguyên
                        </Button>
                      ),
                    },
                  ]}
                />
              ) : null}
            </Card>
          </>
        ) : null}

        <Dialog
          open={Boolean(selectedResource)}
          onClose={() => setSelectedResource(null)}
          title={selectedResource?.title ?? 'Chi tiết tài nguyên'}
          description={selectedResource ? `Bậc truy cập: ${selectedResource.accessTier}` : undefined}
          footer={
            <Button variant="primary" onClick={() => setSelectedResource(null)}>
              Đóng
            </Button>
          }
        >
          {selectedResource ? (
            <div style={{ display: 'grid', gap: '8px', fontSize: 'var(--hust-text-sm)' }}>
              <p style={{ margin: 0 }}>{selectedResource.summary}</p>
              <a href={selectedResource.referenceUrl} target="_blank" rel="noreferrer noopener">
                Liên kết tham chiếu công khai
              </a>
            </div>
          ) : null}
        </Dialog>

        <ConfirmationDialog
          open={sloDialogOpen}
          onCancel={() => setSloDialogOpen(false)}
          onConfirm={() => {
            setSloDialogOpen(false);
            void ssoLogout();
          }}
          title="Xác nhận đăng xuất toàn hệ thống (Single Logout)"
          description="Thao tác này hủy phiên Digital Library và điều hướng tới Keycloak để kết thúc phiên SSO."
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
      <DigitalLibraryApp />
    </ToastProvider>
  </React.StrictMode>,
);
