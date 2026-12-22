# Shared Design System & Frontend Foundation (`@hust-sso/ui`)

## 1. Nguyên tắc thiết kế (Design Principles)

Hệ thống giao diện **HUST SSO Lab** kế thừa tinh thần học thuật **Waseda × Keio × HUST**:

- **Institutional Academic Light-Mode:** Nền giấy ấm (`#FAF9F6`), thẻ nổi trắng tinh khiết (`#FFFFFF`), bề mặt phụ trung tính ấm (`#F3F1EC`), đường viền mảnh (`#E3DFD6` / `#CFCAC0`) và bo góc vừa (`4px`–`12px`). Tránh hoàn toàn glassmorphism, gradient nền nặng hay phong cách dashboard SaaS chung chung.
- **Một hệ thống, bốn bản sắc rõ nét:** Dùng chung hệ token, typography, lưới bố cục và quy tắc truy cập, nhưng phân biệt 4 ứng dụng bằng màu nhấn (`data-app-id`) và trọng tâm bố cục riêng.
- **Chính xác tiếng Việt và dữ liệu học thuật:** Sử dụng font `Be Vietnam Pro` (UI/body), `Newsreader` (tiêu đề học thuật) và `JetBrains Mono` (mã học phần, timestamp UTC, origin). Dùng `font-variant-numeric: tabular-nums` cho bảng điểm và chỉ số.
- **Không lệ thuộc màu sắc đơn thuần:** Mọi trạng thái xác thực/phiên (`active`, `inactive`, `unknown`, `expired`) và vai trò (`STUDENT`, `TEACHER`, `ADMIN`) đều kết hợp **icon SVG nhất quán (`lucide-react`) + nhãn chữ + token màu có độ tương phản >= 4.5:1**.
- **An toàn kiến trúc (Zero Auth Logic in UI Library):** Các Auth UI Primitives chỉ nhận `props` và `callbacks`. Không chứa form nhập mật khẩu trong RP SPA, không lưu JWT/secret/session ID trên trình duyệt, không gọi trực tiếp Keycloak.

---

## 2. Nghiên cứu UI/UX Pro Max & Lý do lựa chọn

Khuyến nghị 03A gồm giữ trạng thái focus rõ ràng, cho phép chuyển focus tới phần tổng hợp lỗi và dùng đúng ngữ nghĩa của control. Khi kiểm thử React, ưu tiên truy vấn theo role hoặc nhãn, tuân thủ quy tắc Hooks và đo hiệu năng trước khi áp dụng React.memo. Đây là tiêu chí tham khảo. Kết quả kiểm thử thực tế được ghi trong [nhật ký](../../../docs/TASK_LOG.md).

Nhóm tham khảo đề xuất của `ui-ux-pro-max` tại 03A. Các tệp [tokens.json](../design-system/hust-sso-lab/tokens.json) và [tokens.css](../design-system/hust-sso-lab/tokens.css) lưu bảng token gốc để đối chiếu với các điều chỉnh dưới đây.
- **Phong cách:** *Minimalism & Swiss Style* (bố cục lưới rõ ràng, khoảng trắng hợp lý, tương phản cao, tránh trang trí thừa, icon SVG đồng nhất, hỗ trợ `prefers-reduced-motion`).
- **Typography truy vấn tiếng Việt:** `Be Vietnam Pro` + `Noto Sans` (tối ưu dấu tiếng Việt) và nhóm serif học thuật (`Crimson Pro` / `EB Garamond` / `Newsreader`).
- **Tinh chỉnh theo bối cảnh Waseda × Keio × HUST:**
  - Chuyển nền từ xám xanh lạnh (`#F8FAFC`) sang giấy ấm (`#FAF9F6`) để giảm mỏi mắt khi đọc bảng điểm/tài liệu và mang lại cảm giác học viện truyền thống.
  - Kết hợp sắc đỏ thẫm HUST/Waseda (`#8F1D2C`) và xanh navy Keio (`#1E3A5F`) cùng xanh ngọc lưu trữ (`#1B4D54`) và chàm quan sát (`#2D3B68`).
  - Đóng gói `@fontsource/be-vietnam-pro`, `@fontsource/newsreader`, `@fontsource/jetbrains-mono` trực tiếp vào bundle để lab hoạt động ổn định ngay cả khi chạy cục bộ offline không có kết nối CDN ngoài.

---

## 3. Hệ thống Token (`src/tokens/tokens.ts` & `src/tokens/tokens.css`)

| Nhóm Token | CSS Custom Properties tiêu biểu | Giá trị / Ghi chú |
| --- | --- | --- |
| **Brand & Accent** | `--hust-crimson`, `--hust-navy`, `--hust-gold`, `--hust-accent` | `#8F1D2C`, `#1E3A5F`, `#8A5A00`; `--hust-accent` đổi theo `[data-app-id]` |
| **Surfaces** | `--hust-surface-canvas`, `--hust-surface-subtle`, `--hust-surface-elevated` | `#FAF9F6`, `#F3F1EC`, `#FFFFFF` |
| **Text Hierarchy** | `--hust-text-primary`, `--hust-text-secondary`, `--hust-text-muted` | `#161B22`, `#424A54`, `#59636E` |
| **Borders** | `--hust-border-subtle`, `--hust-border-default`, `--hust-border-strong` | `#E3DFD6`, `#CFCAC0`, `#9E978B` |
| **Semantic Status** | `--hust-success-*`, `--hust-warning-*`, `--hust-error-*`, `--hust-info-*` | Mỗi trạng thái có bộ `fg`, `bg`, `border`, `solid` |
| **Auth / Session** | `--hust-session-active-*`, `--hust-session-inactive-*`, `--hust-session-unknown-*`, `--hust-session-expired-*` | Tách biệt rõ 4 trạng thái phiên quan sát |
| **Typography** | `--hust-font-sans`, `--hust-font-display`, `--hust-font-mono`, `--hust-text-xs..3xl` | `0.75rem` → `1.875rem`, weight `400..700`, leading `1.25..1.625` |
| **Spacing & Radii** | `--hust-space-1..12`, `--hust-radius-none..pill` | Bội số `4px` (`0.25rem`–`3rem`), radii `0px`–`12px` / `9999px` |
| **Elevation & Focus** | `--hust-shadow-sm..lg`, `--hust-focus-ring`, `--hust-z-*`, `--hust-duration-*` | Focus ring `2px` offset `2px`; `@media (prefers-reduced-motion: reduce)` |

---

## 4. Danh mục Component (`src/components/`)

- **Layout:** `AppShell`, `AppHeader`, `Sidebar`, `MobileNavigation`, `PageHeader`, `Breadcrumb`, `AppIdentity`
- **Inputs:** `Button`, `Input`, `Select`, `Checkbox`, `SearchInput`, `FormField` (tự gán `id`, `aria-invalid`, `aria-describedby` và `role="alert"` cho lỗi)
- **Data:** `Card`, `MetricCard`, `Badge`, `Table`, `EmptyState`, `LoadingState`, `ErrorState`, `Skeleton`
- **Feedback:** `Alert`, `Dialog` (`Modal`), `ConfirmationDialog`, `ToastProvider` / `useToast` / `ToastViewport`
- **Auth UI Primitives (Props & Callbacks Only):** `SessionStatusBadge`, `RoleBadge`, `SignedInUserSummary`, `LoginAction`, `LocalLogoutAction`, `SsoLogoutAction`, `SessionExpiredState`, `IdpUnavailableState`, `ForbiddenState`

---

## 5. Bốn bản sắc ứng dụng (`src/themes/appIdentities.ts`)

| App ID | Mã | Màu nhấn (`--hust-accent`) | Định hướng bố cục | Origin HTTPS |
| --- | --- | --- | --- | --- |
| `student-portal` | `RP-01` | `#1E3A5F` (Keio Navy) | Information-oriented (hồ sơ, điểm, lịch học) | `https://student.hust-sso.test` |
| `elearning` | `RP-02` | `#8F1D2C` (Waseda Crimson) | Course-oriented (học phần, tài liệu, khu giảng viên) | `https://elearning.hust-sso.test` |
| `digital-library` | `RP-03` | `#1B4D54` (Archival Teal) | Search-oriented (tìm kiếm danh mục & phân quyền tài nguyên) | `https://library.hust-sso.test` |
| `sso-visualizer` | `OBS-01` | `#2D3B68` (Telemetry Indigo) | Observability (trạng thái 3 RP, metadata token, audit) | `https://visualizer.hust-sso.test` |

---

## 6. Quy tắc Responsive & Accessibility (WCAG AA)

- **Breakpoints kiểm thử:** `390px` (mobile), `768px` (tablet), `1024px` (laptop), `1440px` (desktop). Ở `< 1024px`, `Sidebar` ẩn và chuyển sang `MobileNavigation` dạng drawer có nút đóng, hỗ trợ phím `Escape`.
- **Không tràn ngang ngoài ý muốn:** `hust-shell-body` dùng `minmax(0, 1fr)`; `Table` bọc trong `.hust-table-scroll` (`overflow-x: auto`) để bảng rộng cuộn cục bộ thay vì làm vỡ viewport.
- **Điều hướng bàn phím:** Có `Skip to main content` link, `:focus-visible` rõ nét, `Dialog` và `MobileNavigation` tự chuyển focus khi mở, đóng bằng `Escape` và trả focus về nút kích hoạt.

---

## 7. Hướng dẫn chạy Showcase (Dev Playground)

Showcase chỉ phục vụ kiểm thử nội bộ tại `showcase/index.html` và **không được export từ `src/index.ts`**, nên không lọt vào bundle production của 3 RP:

```powershell
Set-Location shared/frontend-components
npm.cmd run showcase
# Truy cập http://127.0.0.1:5173
```

---

## 8. Hướng dẫn tích hợp cho TV2 (3 RP) và TV3 (Visualizer)

### Cho TV2 (`applications/student-portal`, `elearning`, `digital-library`)
1. Khai báo dependency cục bộ trong `frontend/package.json` của từng RP: `"@hust-sso/ui": "file:../../../shared/frontend-components"`.
2. Import CSS một lần tại `src/main.tsx`: `import '@hust-sso/ui/styles.css';`.
3. Bọc ứng dụng trong `<ThemeProvider appId="student-portal" syncDocumentAttribute>` và `<AppShell appId="student-portal">`.
4. Ở Task 03B, nối `LoginAction` tới điều hướng top-level `GET /login`, `LocalLogoutAction` tới `POST /logout/local`, `SsoLogoutAction` tới `POST /logout/sso` (kèm CSRF proof của phiên BFF).

### Cho TV3 (`visualizer/`)
1. Khi triển khai ở worktree TV3 (sau khi PR của TV2 được merge vào `main`), dùng lại `ThemeProvider` với `appId="sso-visualizer"` và `AppShell`.
2. Dùng `SessionStatusBadge` cho 3 giá trị `active`, `inactive`, `unknown` từ `GET /api/session/status` (rơi về `unknown` khi lỗi mạng/CORS).
3. Giữ nguyên nhãn phân biệt khu vực `Mô phỏng` với dữ liệu quan sát trực tiếp theo [API_CONTRACT.md](../../../docs/API_CONTRACT.md).
