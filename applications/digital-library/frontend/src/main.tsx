import React, { useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@hust-sso/ui/styles.css';
import {
  Alert,
  AppShell,
  Badge,
  Breadcrumb,
  Card,
  LoginAction,
  PageHeader,
  PUBLIC_LIBRARY_CATALOG,
  SearchInput,
  SessionStatusBadge,
  Table,
  ThemeProvider,
  ToastProvider,
} from '@hust-sso/ui';

export function DigitalLibraryShell() {
  const [activeNav, setActiveNav] = useState('catalog');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return PUBLIC_LIBRARY_CATALOG;
    }
    return PUBLIC_LIBRARY_CATALOG.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.authors.toLowerCase().includes(q) ||
        b.courseCode.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <ThemeProvider appId="digital-library" syncDocumentAttribute>
      <AppShell
        appId="digital-library"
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
                { label: 'Digital Library' },
                { label: 'Khung giao diện Phase 03A' },
              ]}
            />
          }
          title="Thư viện số Học thuật (Digital Library)"
          description="Giao diện ưu tiên tra cứu danh mục sách công khai và bậc tài nguyên phân quyền giả lập."
          actions={<Badge tone="accent">Origin: library.hust-sso.test</Badge>}
        />

        <Alert tone="info" title="Chưa kết nối BFF / OIDC trong Task 03A">
          Danh mục bên dưới dùng tên sách/tác giả công khai và trạng thái cấp quyền giả lập.
        </Alert>

        <Card title="Tra cứu tài liệu">
          <SearchInput
            value={query}
            onValueChange={setQuery}
            placeholder="Tìm theo nhan đề, tác giả hoặc mã học phần (vd: IT4015)…"
            aria-label="Tìm kiếm tài liệu thư viện"
          />
          <Table
            caption="Danh mục tài liệu mẫu"
            rows={rows}
            getRowKey={(b) => b.id}
            columns={[
              { key: 'code', header: 'Mã HP', render: (b) => <span className="hust-mono">{b.courseCode}</span> },
              { key: 'title', header: 'Nhan đề', render: (b) => b.title },
              { key: 'authors', header: 'Tác giả', render: (b) => b.authors },
              { key: 'pub', header: 'Xuất bản', render: (b) => b.publisherYear },
              {
                key: 'tier',
                header: 'Phân quyền mẫu',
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
      <DigitalLibraryShell />
    </ToastProvider>
  </React.StrictMode>,
);
