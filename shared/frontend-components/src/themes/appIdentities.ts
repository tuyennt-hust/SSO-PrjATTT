export type AppIdentityId =
  | 'student-portal'
  | 'elearning'
  | 'digital-library'
  | 'sso-visualizer';

export interface AppNavItem {
  id: string;
  label: string;
  href: string;
  description?: string;
}

export interface AppIdentityConfig {
  id: AppIdentityId;
  code: string;
  name: string;
  shortName: string;
  subtitle: string;
  inspiration: string;
  layoutFocus: 'information' | 'course' | 'search' | 'observability';
  origin: string;
  accentHex: string;
  accentSoftHex: string;
  disclaimer: string;
  officialReferences: Array<{ label: string; url: string }>;
  defaultNav: AppNavItem[];
}

export const SIMULATION_DISCLAIMER =
  'HUST SSO Lab — Academic Simulation System. Mọi tài khoản, điểm số, lịch học và phiên xác thực đều phục vụ nghiên cứu học thuật cục bộ.';

export const OFFICIAL_HUST_REFERENCES = [
  { label: 'Cổng thông tin ĐHBK Hà Nội', url: 'https://hust.edu.vn' },
  { label: 'Cổng đào tạo CTT', url: 'https://ctt.hust.edu.vn' },
  { label: 'Trường CNTT & Truyền thông (SoICT)', url: 'https://soict.hust.edu.vn' },
  { label: 'Thư viện Tạ Quang Bửu', url: 'https://library.hust.edu.vn' },
] as const;

export const APP_IDENTITIES: Record<AppIdentityId, AppIdentityConfig> = {
  'student-portal': {
    id: 'student-portal',
    code: 'RP-01',
    name: 'Student Portal',
    shortName: 'Cổng Sinh viên',
    subtitle: 'Hồ sơ học vụ, bảng điểm và thời khóa biểu giả lập',
    inspiration: 'Keio Academic Information Workspace',
    layoutFocus: 'information',
    origin: 'https://student.hust-sso.test',
    accentHex: '#1E3A5F',
    accentSoftHex: '#EEF3F9',
    disclaimer: SIMULATION_DISCLAIMER,
    officialReferences: [
      { label: 'CTT HUST (tham chiếu công khai)', url: 'https://ctt.hust.edu.vn' },
      { label: 'HUST (tham chiếu công khai)', url: 'https://hust.edu.vn' },
    ],
    defaultNav: [
      { id: 'overview', label: 'Tổng quan học vụ', href: '#overview' },
      { id: 'schedule', label: 'Thời khóa biểu', href: '#schedule' },
      { id: 'grades', label: 'Kết quả học tập', href: '#grades' },
      { id: 'account', label: 'Hồ sơ & Tài khoản', href: '#account' },
    ],
  },
  elearning: {
    id: 'elearning',
    code: 'RP-02',
    name: 'E-Learning',
    shortName: 'Học tập trực tuyến',
    subtitle: 'Học phần, tài liệu bài giảng, bài tập và khu giảng viên',
    inspiration: 'Waseda Course-Oriented LMS',
    layoutFocus: 'course',
    origin: 'https://elearning.hust-sso.test',
    accentHex: '#8F1D2C',
    accentSoftHex: '#FDF2F3',
    disclaimer: SIMULATION_DISCLAIMER,
    officialReferences: [
      { label: 'SoICT HUST (tham chiếu công khai)', url: 'https://soict.hust.edu.vn' },
      { label: 'HUST (tham chiếu công khai)', url: 'https://hust.edu.vn' },
    ],
    defaultNav: [
      { id: 'courses', label: 'Học phần của tôi', href: '#courses' },
      { id: 'materials', label: 'Tài liệu học tập', href: '#materials' },
      { id: 'assignments', label: 'Bài tập & Nộp bài', href: '#assignments' },
      { id: 'teacher', label: 'Khu vực Giảng viên', href: '#teacher' },
    ],
  },
  'digital-library': {
    id: 'digital-library',
    code: 'RP-03',
    name: 'Digital Library',
    shortName: 'Thư viện số',
    subtitle: 'Tra cứu danh mục sách, giáo trình và tài nguyên phân quyền',
    inspiration: 'Institutional Archival Search Catalog',
    layoutFocus: 'search',
    origin: 'https://library.hust-sso.test',
    accentHex: '#1B4D54',
    accentSoftHex: '#ECF5F6',
    disclaimer: SIMULATION_DISCLAIMER,
    officialReferences: [
      { label: 'Thư viện HUST (tham chiếu công khai)', url: 'https://library.hust.edu.vn' },
    ],
    defaultNav: [
      { id: 'catalog', label: 'Tra cứu danh mục', href: '#catalog' },
      { id: 'collections', label: 'Giáo trình CNTT', href: '#collections' },
      { id: 'restricted', label: 'Tài nguyên hạn chế', href: '#restricted' },
    ],
  },
  'sso-visualizer': {
    id: 'sso-visualizer',
    code: 'OBS-01',
    name: 'SSO Visualizer',
    shortName: 'Quan sát SSO & Bảo mật',
    subtitle: 'Trạng thái phiên 3 RP, metadata token đã lọc và nhật ký sự kiện',
    inspiration: 'Precision Security Telemetry Console',
    layoutFocus: 'observability',
    origin: 'https://visualizer.hust-sso.test',
    accentHex: '#2D3B68',
    accentSoftHex: '#EEF0F8',
    disclaimer: SIMULATION_DISCLAIMER,
    officialReferences: [
      { label: 'HUST (tham chiếu công khai)', url: 'https://hust.edu.vn' },
    ],
    defaultNav: [
      { id: 'sessions', label: 'Phiên 3 ứng dụng', href: '#sessions' },
      { id: 'flow', label: 'Luồng OIDC (Mô phỏng)', href: '#flow' },
      { id: 'metadata', label: 'Metadata Token', href: '#metadata' },
      { id: 'audit', label: 'Sự kiện xác thực', href: '#audit' },
    ],
  },
};

export function getAppIdentity(appId: AppIdentityId): AppIdentityConfig {
  return APP_IDENTITIES[appId];
}
