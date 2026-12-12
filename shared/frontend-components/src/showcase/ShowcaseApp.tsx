import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  KeyRound,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { ForbiddenState } from '../components/auth/ForbiddenState';
import { IdpUnavailableState } from '../components/auth/IdpUnavailableState';
import { LocalLogoutAction } from '../components/auth/LocalLogoutAction';
import { LoginAction } from '../components/auth/LoginAction';
import { RoleBadge } from '../components/auth/RoleBadge';
import { SessionExpiredState } from '../components/auth/SessionExpiredState';
import { SessionStatusBadge } from '../components/auth/SessionStatusBadge';
import { SignedInUserSummary } from '../components/auth/SignedInUserSummary';
import { SsoLogoutAction } from '../components/auth/SsoLogoutAction';
import { Badge } from '../components/data/Badge';
import { Card } from '../components/data/Card';
import { EmptyState } from '../components/data/EmptyState';
import { ErrorState } from '../components/data/ErrorState';
import { LoadingState } from '../components/data/LoadingState';
import { MetricCard } from '../components/data/MetricCard';
import { Skeleton } from '../components/data/Skeleton';
import { Table } from '../components/data/Table';
import { Alert } from '../components/feedback/Alert';
import { ConfirmationDialog } from '../components/feedback/ConfirmationDialog';
import { Dialog } from '../components/feedback/Dialog';
import { useToast } from '../components/feedback/Toast';
import { Button } from '../components/inputs/Button';
import { Checkbox } from '../components/inputs/Checkbox';
import { FormField } from '../components/inputs/FormField';
import { Input } from '../components/inputs/Input';
import { SearchInput } from '../components/inputs/SearchInput';
import { Select } from '../components/inputs/Select';
import { AppShell } from '../components/layout/AppShell';
import { Breadcrumb } from '../components/layout/Breadcrumb';
import { PageHeader } from '../components/layout/PageHeader';
import {
  HUST_COURSE_FIXTURES,
  PUBLIC_LIBRARY_CATALOG,
  SYNTHETIC_GRADES,
  SYNTHETIC_SCHEDULE,
  SYNTHETIC_USERS,
  SYNTHETIC_VISUALIZER_SESSIONS,
  type SessionStatusValue,
  type UserRole,
} from '../fixtures/academicFixtures';
import {
  APP_IDENTITIES,
  type AppIdentityId,
  type AppNavItem,
} from '../themes/appIdentities';
import { designTokens } from '../tokens/tokens';

const SHOWCASE_SECTIONS: AppNavItem[] = [
  { id: 'tokens', label: '1. Design Tokens', href: '#tokens' },
  { id: 'inputs', label: '2. Inputs & Validation', href: '#inputs' },
  { id: 'data', label: '3. Data & States', href: '#data' },
  { id: 'feedback', label: '4. Feedback & Dialogs', href: '#feedback' },
  { id: 'auth', label: '5. Auth UI Primitives', href: '#auth' },
  { id: 'previews', label: '6. 4 App Identities', href: '#previews' },
];

const COLOR_SWATCHES = [
  { name: 'Waseda/HUST Crimson', token: '--hust-crimson', hex: designTokens.color.brand.crimson },
  { name: 'Keio Navy', token: '--hust-navy', hex: designTokens.color.brand.navy },
  { name: 'Scholarly Gold', token: '--hust-gold', hex: designTokens.color.brand.gold },
  { name: 'Paper Canvas', token: '--hust-surface-canvas', hex: designTokens.color.surface.canvas },
  { name: 'Subtle Surface', token: '--hust-surface-subtle', hex: designTokens.color.surface.subtle },
  { name: 'Primary Ink', token: '--hust-text-primary', hex: designTokens.color.text.primary },
  { name: 'Border Default', token: '--hust-border-default', hex: designTokens.color.border.default },
  { name: 'Success FG', token: '--hust-success-fg', hex: designTokens.color.semantic.success.fg },
  { name: 'Warning FG', token: '--hust-warning-fg', hex: designTokens.color.semantic.warning.fg },
  { name: 'Error FG', token: '--hust-error-fg', hex: designTokens.color.semantic.error.fg },
];

export function ShowcaseApp() {
  const [activeAppId, setActiveAppId] = useState<AppIdentityId>('student-portal');
  const [activeSection, setActiveSection] = useState<string>('tokens');
  const [previewRole, setPreviewRole] = useState<UserRole>('STUDENT');
  const [previewSession, setPreviewSession] = useState<SessionStatusValue>('active');

  const [searchQuery, setSearchQuery] = useState('');
  const [courseCodeInput, setCourseCodeInput] = useState('IT4015');
  const [selectedDepartment, setSelectedDepartment] = useState('SoICT');
  const [ackSimulation, setAckSimulation] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const { pushToast } = useToast();

  const courseCodeError = useMemo(() => {
    const trimmed = courseCodeInput.trim();
    if (!trimmed) {
      return 'Vui lòng nhập mã học phần (ví dụ: IT4015).';
    }
    if (!/^[A-Z]{2}\d{4}$/.test(trimmed)) {
      return 'Mã học phần cần theo định dạng 2 chữ hoa + 4 chữ số (ví dụ: IT4015).';
    }
    return undefined;
  }, [courseCodeInput]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return PUBLIC_LIBRARY_CATALOG;
    }
    return PUBLIC_LIBRARY_CATALOG.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.authors.toLowerCase().includes(q) ||
        b.courseCode.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const activeIdentity = APP_IDENTITIES[activeAppId];
  const syntheticUser = SYNTHETIC_USERS[previewRole];

  return (
    <AppShell
      appId={activeAppId}
      navItems={SHOWCASE_SECTIONS}
      activeNavId={activeSection}
      onSelectNav={(id) => {
        setActiveSection(id);
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }}
      headerRight={
        <div className="hust-auth-actions">
          <Badge tone="accent">Dev Showcase Only · Excluded from RP Prod</Badge>
          <SessionStatusBadge status={previewSession} />
        </div>
      }
      sidebarFooter={
        <Card title="Chuyển ngữ cảnh App" description="Xem thử 4 bản sắc từ cùng token">
          <FormField label="App Identity">
            <Select
              value={activeAppId}
              onChange={(e) => setActiveAppId(e.target.value as AppIdentityId)}
              options={[
                { value: 'student-portal', label: 'Student Portal (Keio Navy)' },
                { value: 'elearning', label: 'E-Learning (Waseda Crimson)' },
                { value: 'digital-library', label: 'Digital Library (Archival Teal)' },
                { value: 'sso-visualizer', label: 'SSO Visualizer (Telemetry Indigo)' },
              ]}
            />
          </FormField>
          <FormField label="Vai trò giả lập">
            <Select
              value={previewRole}
              onChange={(e) => setPreviewRole(e.target.value as UserRole)}
              options={[
                { value: 'STUDENT', label: 'STUDENT (Sinh viên)' },
                { value: 'TEACHER', label: 'TEACHER (Giảng viên)' },
                { value: 'ADMIN', label: 'ADMIN (Quản trị lab)' },
              ]}
            />
          </FormField>
          <FormField label="Trạng thái phiên">
            <Select
              value={previewSession}
              onChange={(e) => setPreviewSession(e.target.value as SessionStatusValue)}
              options={[
                { value: 'active', label: 'active' },
                { value: 'inactive', label: 'inactive' },
                { value: 'unknown', label: 'unknown' },
                { value: 'expired', label: 'expired' },
              ]}
            />
          </FormField>
        </Card>
      }
    >
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[
              { label: 'HUST SSO Lab', href: '#tokens' },
              { label: 'Design System Showcase' },
              { label: activeIdentity.name },
            ]}
          />
        }
        title="Shared Design System & Frontend Foundation"
        description="Hệ thống giao diện học thuật Waseda × Keio × HUST cho 3 Relying Parties và SSO Visualizer. Toàn bộ dữ liệu hiển thị là fixture giả lập phục vụ kiểm thử UI."
        actions={
          <Button
            variant="primary"
            onClick={() =>
              pushToast({
                tone: 'info',
                title: 'Showcase Playground',
                description: `Đang xem trước bản sắc ${activeIdentity.name} (${activeIdentity.code}).`,
              })
            }
          >
            Thử Toast thông báo
          </Button>
        }
      />

      {/* Section 1: Tokens */}
      <section id="tokens" className="hust-showcase-section" aria-labelledby="heading-tokens">
        <div className="hust-showcase-section-head">
          <div>
            <h2 id="heading-tokens" className="hust-showcase-heading">
              1. Design Tokens (Màu sắc, Chữ, Khoảng cách và Bề mặt)
            </h2>
            <p className="hust-showcase-lead">
              Bảng màu giấy ấm học thuật với độ tương phản tối thiểu 4.5:1 và bộ font tiếng Việt đóng gói cục bộ.
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '12px',
          }}
        >
          {COLOR_SWATCHES.map((swatch) => (
            <div
              key={swatch.token}
              style={{
                border: '1px solid var(--hust-border-subtle)',
                borderRadius: 'var(--hust-radius-md)',
                overflow: 'hidden',
                backgroundColor: 'var(--hust-surface-elevated)',
              }}
            >
              <div
                style={{
                  height: '44px',
                  backgroundColor: swatch.hex,
                  borderBottom: '1px solid var(--hust-border-subtle)',
                }}
              />
              <div style={{ padding: '10px' }}>
                <div style={{ fontSize: 'var(--hust-text-xs)', fontWeight: 600 }}>
                  {swatch.name}
                </div>
                <div
                  className="hust-mono"
                  style={{ fontSize: 'var(--hust-text-xs)', color: 'var(--hust-text-muted)' }}
                >
                  {swatch.hex} · {swatch.token}
                </div>
              </div>
            </div>
          ))}
        </div>

        <Card title="Hệ chữ (Typography Scale)">
          <div style={{ fontFamily: 'var(--hust-font-display)', fontSize: 'var(--hust-text-2xl)', fontWeight: 700 }}>
            Newsreader Display: Trường Đại học Bách khoa Hà Nội (Mô phỏng)
          </div>
          <div style={{ fontFamily: 'var(--hust-font-sans)', fontSize: 'var(--hust-text-base)' }}>
            Be Vietnam Pro UI: Hỗ trợ dấu tiếng Việt chuẩn xác, rõ nét ở kích thước bảng dữ liệu và biểu mẫu.
          </div>
          <div className="hust-mono" style={{ fontSize: 'var(--hust-text-sm)', color: 'var(--hust-text-secondary)' }}>
            JetBrains Mono: IT4015 · 2026-12-11T13:45:00Z · __Host-hust-student
          </div>
        </Card>
      </section>

      {/* Section 2: Inputs */}
      <section id="inputs" className="hust-showcase-section" aria-labelledby="heading-inputs">
        <div className="hust-showcase-section-head">
          <div>
            <h2 id="heading-inputs" className="hust-showcase-heading">
              2. Inputs và Kiểm tra hợp lệ
            </h2>
            <p className="hust-showcase-lead">
              Các biến thể Button, Input, Select, Checkbox, SearchInput và FormField liên kết lỗi truy cập (aria-invalid).
            </p>
          </div>
        </div>

        <Card>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Button variant="primary">Primary Action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="primary" loading>
              Đang xử lý
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '16px',
            }}
          >
            <FormField
              label="Mã học phần tra cứu"
              required
              hint="Thử xóa hoặc nhập sai định dạng (vd: abc) để kiểm tra thông báo lỗi."
              error={courseCodeError}
            >
              <Input
                value={courseCodeInput}
                onChange={(e) => setCourseCodeInput(e.target.value.toUpperCase())}
                placeholder="IT4015"
              />
            </FormField>

            <FormField label="Đơn vị chuyên môn" hint="Danh mục thuộc SoICT hoặc SOFL giả lập">
              <Select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                options={[
                  { value: 'SoICT', label: 'Trường CNTT & TT (SoICT)' },
                  { value: 'SOFL', label: 'Khoa Ngoại ngữ (HEDSPI)' },
                ]}
              />
            </FormField>

            <FormField label="Tìm kiếm nhanh tài liệu">
              <SearchInput
                value={searchQuery}
                onValueChange={setSearchQuery}
                placeholder="Tìm OAuth, IT4015, Stallings…"
              />
            </FormField>
          </div>

          <Checkbox
            checked={ackSimulation}
            onChange={(e) => setAckSimulation(e.target.checked)}
            label="Xác nhận đây là dữ liệu học thuật giả lập (không kết nối dữ liệu thật của HUST)"
            description="Tuân thủ chính sách tách biệt dữ liệu mô phỏng trong Task 03A."
          />
        </Card>
      </section>

      {/* Section 3: Data & States */}
      <section id="data" className="hust-showcase-section" aria-labelledby="heading-data">
        <div className="hust-showcase-section-head">
          <div>
            <h2 id="heading-data" className="hust-showcase-heading">
              3. Hiển thị dữ liệu, Bảng và Trạng thái bất đồng bộ
            </h2>
            <p className="hust-showcase-lead">
              MetricCard với tabular-nums, Badge, Table có chú thích bảng, Skeleton, Loading, Empty và trạng thái lỗi.
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <MetricCard
            label="Tín chỉ tích lũy (Giả lập)"
            value="96 / 132"
            note="Kỳ học giả lập 2026.1"
            icon={<BookOpen size={16} strokeWidth={1.75} />}
          />
          <MetricCard
            label="CPA (Giả lập)"
            value="3.48"
            note="Xếp loại Giỏi (Mô phỏng)"
            icon={<ShieldCheck size={16} strokeWidth={1.75} />}
          />
          <MetricCard
            label="Học phần đang theo dõi"
            value={HUST_COURSE_FIXTURES.length}
            note="Mã học phần công khai HUST"
            icon={<Layers size={16} strokeWidth={1.75} />}
          />
        </div>

        <Table
          caption="Bảng điểm học phần mẫu (Dữ liệu sinh viên giả lập, mã học phần HUST công khai)"
          rows={SYNTHETIC_GRADES}
          getRowKey={(row) => row.code}
          columns={[
            {
              key: 'code',
              header: 'Mã HP',
              render: (r) => <span className="hust-mono">{r.code}</span>,
            },
            { key: 'title', header: 'Tên học phần', render: (r) => r.titleVi },
            {
              key: 'credits',
              header: 'TC',
              align: 'right',
              numeric: true,
              render: (r) => r.credits,
            },
            {
              key: 'mid',
              header: 'Giữa kỳ (GL)',
              align: 'right',
              numeric: true,
              render: (r) => r.midtermSynthetic.toFixed(1),
            },
            {
              key: 'fin',
              header: 'Cuối kỳ (GL)',
              align: 'right',
              numeric: true,
              render: (r) => r.finalSynthetic.toFixed(1),
            },
            {
              key: 'letter',
              header: 'Điểm chữ',
              render: (r) => <Badge tone="accent">{r.letterSynthetic}</Badge>,
            },
          ]}
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          <Card title="Skeleton Loader">
            <Skeleton height="18px" width="60%" />
            <Skeleton lines={3} height="12px" />
          </Card>
          <LoadingState
            title="Đang đồng bộ danh mục"
            description="Minh họa trạng thái tải giữ ổn định bố cục trang."
          />
          <EmptyState
            title="Không có kết quả tìm kiếm"
            description="Thử từ khóa khác như mã học phần IT4015 hoặc tác giả giáo trình."
          />
          <ErrorState
            title="Không tải được tài nguyên mẫu"
            description="Lỗi cục bộ được cô lập với thông báo rõ nguyên nhân và nút thử lại."
            action={<Button variant="secondary" size="sm">Thử lại</Button>}
          />
        </div>
      </section>

      {/* Section 4: Feedback */}
      <section id="feedback" className="hust-showcase-section" aria-labelledby="heading-feedback">
        <div className="hust-showcase-section-head">
          <div>
            <h2 id="heading-feedback" className="hust-showcase-heading">
              4. Feedback: Alert, Dialog, Toast và ConfirmationDialog
            </h2>
            <p className="hust-showcase-lead">
              Hộp thoại hỗ trợ phím Escape, quản lý focus và thông báo trạng thái rõ ràng.
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '10px' }}>
          <Alert tone="info" title="Thông báo học vụ (Mô phỏng)">
            Phiên trình diễn tuân thủ tách biệt 3 origin độc lập và không lưu trữ token trên trình duyệt.
          </Alert>
          <Alert tone="success" title="Cấu hình TLS & CA Lab">
            Thông điệp thành công kết hợp icon và sắc độ dễ phân biệt, không phụ thuộc màu sắc đơn thuần.
          </Alert>
          <Alert tone="warning" title="Cảnh báo hết hạn phiên">
            Phiên làm việc sắp kết thúc theo chính sách TTL giả lập của lab.
          </Alert>
          <Alert tone="error" title="Từ chối quyền truy cập">
            Tác vụ yêu cầu vai trò TEACHER hoặc ADMIN tại backend.
          </Alert>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Mở Dialog thông tin
          </Button>
          <Button variant="danger" onClick={() => setConfirmLogoutOpen(true)}>
            Mở ConfirmationDialog (SSO Logout)
          </Button>
        </div>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Chi tiết học phần (Mô phỏng)"
          description="Hộp thoại hỗ trợ Escape để đóng và tự trả focus về nút kích hoạt."
          footer={
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              Đóng
            </Button>
          }
        >
          <p style={{ margin: 0, fontSize: 'var(--hust-text-sm)' }}>
            Học phần <span className="hust-mono">IT4015 (Nhập môn An toàn thông tin)</span> thuộc nhóm học phần chuyên ngành SoICT. Dữ liệu tiến độ học tập là giả lập.
          </p>
        </Dialog>

        <ConfirmationDialog
          open={confirmLogoutOpen}
          onCancel={() => setConfirmLogoutOpen(false)}
          onConfirm={() => {
            setConfirmLogoutOpen(false);
            setPreviewSession('inactive');
            pushToast({
              tone: 'warning',
              title: 'Callback SSO Logout (Mô phỏng)',
              description: 'Đã kích hoạt callback mô phỏng. Không gọi Keycloak thật trong Task 03A.',
            });
          }}
          title="Xác nhận đăng xuất toàn hệ thống (SSO)"
          description="Trong pha tích hợp BFF, thao tác này sẽ chuyển hướng qua endpoint end_session của IdP và thu hồi phiên các ứng dụng tham gia."
          confirmLabel="Thực hiện callback mô phỏng"
          confirmVariant="danger"
        />
      </section>

      {/* Section 5: Auth UI Primitives */}
      <section id="auth" className="hust-showcase-section" aria-labelledby="heading-auth">
        <div className="hust-showcase-section-head">
          <div>
            <h2 id="heading-auth" className="hust-showcase-heading">
              5. Auth UI Primitives (Props và Callbacks, Zero Auth Logic)
            </h2>
            <p className="hust-showcase-lead">
              Không chứa form mật khẩu, không lưu token, không gọi Keycloak/OIDC. Chỉ trình diễn các trạng thái và nút điều hướng/callback.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <SessionStatusBadge status="active" />
          <SessionStatusBadge status="inactive" />
          <SessionStatusBadge status="unknown" />
          <SessionStatusBadge status="expired" />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <RoleBadge userRole="STUDENT" />
          <RoleBadge userRole="TEACHER" />
          <RoleBadge userRole="ADMIN" />
        </div>

        <SignedInUserSummary
          displayName={syntheticUser.displayName}
          username={syntheticUser.username}
          userRole={syntheticUser.role}
          sessionStatus={previewSession}
          actions={
            <div className="hust-auth-actions">
              <LoginAction
                size="sm"
                onLogin={() =>
                  pushToast({
                    tone: 'info',
                    title: 'LoginAction callback',
                    description: 'Trong BFF thật sẽ điều hướng top-level tới GET /login.',
                  })
                }
              />
              <LocalLogoutAction
                onLocalLogout={() =>
                  pushToast({
                    tone: 'info',
                    title: 'LocalLogoutAction callback',
                    description: 'Chỉ hủy phiên tại RP hiện tại (mô phỏng).',
                  })
                }
              />
              <SsoLogoutAction onSsoLogout={() => setConfirmLogoutOpen(true)} />
            </div>
          }
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '12px',
          }}
        >
          <SessionExpiredState
            onLogin={() =>
              pushToast({
                tone: 'info',
                title: 'Khôi phục phiên',
                description: 'Callback đăng nhập lại từ SessionExpiredState.',
              })
            }
          />
          <IdpUnavailableState
            onRetry={() =>
              pushToast({
                tone: 'warning',
                title: 'Kiểm tra kết nối IdP',
                description: 'Callback thử lại từ IdpUnavailableState (HTTP 503).',
              })
            }
          />
          <ForbiddenState
            requiredRole="TEACHER hoặc ADMIN"
            onBack={() =>
              pushToast({
                tone: 'info',
                title: 'Quay lại khu vực hợp lệ',
                description: 'Callback điều hướng từ ForbiddenState (HTTP 403).',
              })
            }
          />
        </div>
      </section>

      {/* Section 6: 4 App Identity Previews */}
      <section id="previews" className="hust-showcase-section" aria-labelledby="heading-previews">
        <div className="hust-showcase-section-head">
          <div>
            <h2 id="heading-previews" className="hust-showcase-heading">
              6. Xem trước bản sắc hiện tại: {activeIdentity.name} ({activeIdentity.code})
            </h2>
            <p className="hust-showcase-lead">
              Phong cách tham chiếu: {activeIdentity.inspiration} · Origin: {activeIdentity.origin}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {(Object.keys(APP_IDENTITIES) as AppIdentityId[]).map((id) => (
              <Button
                key={id}
                size="sm"
                variant={id === activeAppId ? 'primary' : 'secondary'}
                onClick={() => setActiveAppId(id)}
              >
                {APP_IDENTITIES[id].name}
              </Button>
            ))}
          </div>
        </div>

        {activeAppId === 'student-portal' ? (
          <div style={{ display: 'grid', gap: '16px' }}>
            <Alert tone="info" title="Student Portal (Information-Oriented, Keio-inspired)">
              Ưu tiên bảng biểu rõ ràng, thời khóa biểu, điểm tổng hợp và thông tin hồ sơ sinh viên giả lập.
            </Alert>
            <Table
              caption="Thời khóa biểu tuần mẫu (Giả lập)"
              rows={SYNTHETIC_SCHEDULE}
              getRowKey={(s) => `${s.day}-${s.courseCode}`}
              columns={[
                { key: 'day', header: 'Thứ', render: (s) => s.day },
                {
                  key: 'time',
                  header: 'Khung giờ',
                  render: (s) => <span className="hust-mono">{s.timeRange}</span>,
                },
                {
                  key: 'code',
                  header: 'Mã HP',
                  render: (s) => <span className="hust-mono">{s.courseCode}</span>,
                },
                { key: 'title', header: 'Học phần', render: (s) => s.courseTitle },
                {
                  key: 'room',
                  header: 'Phòng',
                  render: (s) => (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
                      {s.roomSynthetic}
                    </span>
                  ),
                },
              ]}
            />
          </div>
        ) : null}

        {activeAppId === 'elearning' ? (
          <div style={{ display: 'grid', gap: '16px' }}>
            <Alert tone="info" title="E-Learning (Course-Oriented, Waseda-inspired)">
              Nhấn mạnh thẻ học phần, tiến độ học tập giả lập, hạn bài tập và phân quyền khu vực giảng viên.
            </Alert>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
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
          </div>
        ) : null}

        {activeAppId === 'digital-library' ? (
          <div style={{ display: 'grid', gap: '16px' }}>
            <Alert tone="info" title="Digital Library (Search-Oriented)">
              Thanh tìm kiếm là trọng tâm màn hình, kết hợp bảng tài nguyên theo bậc phân quyền (Public / Teaching / Restricted).
            </Alert>
            <SearchInput
              value={searchQuery}
              onValueChange={setSearchQuery}
              placeholder="Tìm theo tên sách, tác giả hoặc mã học phần (vd: IT4015, OAuth)…"
              aria-label="Tìm kiếm danh mục sách"
            />
            <Table
              caption="Danh mục tài liệu học thuật tham chiếu (Metadata công khai và cấp truy cập giả lập)"
              rows={filteredBooks}
              getRowKey={(b) => b.id}
              columns={[
                {
                  key: 'code',
                  header: 'HP',
                  render: (b) => <span className="hust-mono">{b.courseCode}</span>,
                },
                { key: 'title', header: 'Nhan đề', render: (b) => b.title },
                { key: 'authors', header: 'Tác giả', render: (b) => b.authors },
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
          </div>
        ) : null}

        {activeAppId === 'sso-visualizer' ? (
          <div style={{ display: 'grid', gap: '16px' }}>
            <Alert tone="info" title="SSO Visualizer (Security Observability)">
              Chỉ hiển thị trạng thái phiên, loại token và hạn đã lọc (active / inactive / unknown). Không hiển thị JWT thô, sid, sub hay cookie ID.
            </Alert>
            <Table
              caption="Trạng thái quan sát 3 RP (Dữ liệu mô phỏng cho Showcase)"
              rows={SYNTHETIC_VISUALIZER_SESSIONS}
              getRowKey={(s) => s.appId}
              columns={[
                { key: 'app', header: 'Ứng dụng', render: (s) => s.appName },
                {
                  key: 'origin',
                  header: 'Origin',
                  render: (s) => <span className="hust-mono">{s.origin}</span>,
                },
                {
                  key: 'status',
                  header: 'Trạng thái',
                  render: (s) => <SessionStatusBadge status={s.status} />,
                },
                {
                  key: 'token',
                  header: 'Metadata Token',
                  render: (s) => (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <KeyRound size={14} strokeWidth={1.75} aria-hidden="true" />
                      {s.tokenKind} · {s.expiryState}
                    </span>
                  ),
                },
                {
                  key: 'time',
                  header: 'Observed At (UTC)',
                  render: (s) => <span className="hust-mono">{s.observedAtUtc}</span>,
                },
              ]}
            />
          </div>
        ) : null}
      </section>
    </AppShell>
  );
}
