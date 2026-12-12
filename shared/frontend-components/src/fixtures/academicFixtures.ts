/**
 * Labeled Academic Fixtures for HUST SSO Lab
 * Policy:
 * - Real public HUST course codes/titles, public textbooks, and public official domains are allowed.
 * - All student names, student IDs, synthetic emails, grades, CPA, schedules, and session states are synthetic.
 * - Zero raw tokens, secrets, passwords, or real PII.
 */

export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type SessionStatusValue = 'active' | 'inactive' | 'unknown' | 'expired';

export interface SyntheticCourse {
  code: string;
  titleVi: string;
  credits: number;
  department: string;
  semester: string;
  syntheticProgressPct: number;
  syntheticInstructor: string;
  nextDeadlineLabel: string;
}

export interface SyntheticGradeRow {
  code: string;
  titleVi: string;
  credits: number;
  midtermSynthetic: number;
  finalSynthetic: number;
  letterSynthetic: string;
}

export interface SyntheticScheduleSlot {
  day: string;
  timeRange: string;
  courseCode: string;
  courseTitle: string;
  roomSynthetic: string;
}

export interface PublicBookMetadata {
  id: string;
  title: string;
  authors: string;
  publisherYear: string;
  courseCode: string;
  accessTier: 'PUBLIC_CATALOG' | 'TEACHING_RESOURCE' | 'RESTRICTED_LAB';
  availabilityLabel: string;
}

export interface SafeSessionMetadataFixture {
  appId: 'student-portal' | 'elearning' | 'digital-library';
  appName: string;
  origin: string;
  status: SessionStatusValue;
  observedAtUtc: string;
  tokenKind: 'Access Token' | 'ID Token' | 'None';
  verificationState: 'valid' | 'unknown';
  expiryState: 'current' | 'expired' | 'unknown';
  expiresAtUtc: string | null;
}

export const SYNTHETIC_USERS: Record<
  UserRole,
  {
    username: string;
    displayName: string;
    syntheticId: string;
    syntheticEmail: string;
    faculty: string;
    role: UserRole;
  }
> = {
  STUDENT: {
    username: 'lab-student',
    displayName: 'Nguyễn Minh Hoàng (Giả lập)',
    syntheticId: 'SV-SIM-20229901',
    syntheticEmail: 'lab-student@lab.hust-sso.test',
    faculty: 'Trường CNTT & TT (Mô phỏng)',
    role: 'STUDENT',
  },
  TEACHER: {
    username: 'lab-teacher',
    displayName: 'TS. Trần Quốc Việt (Giả lập)',
    syntheticId: 'GV-SIM-1904',
    syntheticEmail: 'lab-teacher@lab.hust-sso.test',
    faculty: 'Khoa Khoa học Máy tính (Mô phỏng)',
    role: 'TEACHER',
  },
  ADMIN: {
    username: 'lab-app-admin',
    displayName: 'Quản trị Lab Học vụ (Giả lập)',
    syntheticId: 'AD-SIM-001',
    syntheticEmail: 'lab-app-admin@lab.hust-sso.test',
    faculty: 'Phòng Hạ tầng Số Lab (Mô phỏng)',
    role: 'ADMIN',
  },
};

export const HUST_COURSE_FIXTURES: SyntheticCourse[] = [
  {
    code: 'IT4015',
    titleVi: 'Nhập môn An toàn thông tin',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 78,
    syntheticInstructor: 'TS. Trần Quốc Việt (Giả lập)',
    nextDeadlineLabel: 'Báo cáo OIDC Threat Model · Thứ Sáu',
  },
  {
    code: 'IT3080',
    titleVi: 'Mạng máy tính',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 65,
    syntheticInstructor: 'ThS. Phạm Lan Anh (Giả lập)',
    nextDeadlineLabel: 'Bài tập TLS Handshake · Thứ Ba',
  },
  {
    code: 'IT3070',
    titleVi: 'Nguyên lý hệ điều hành',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 84,
    syntheticInstructor: 'TS. Lê Hải Nam (Giả lập)',
    nextDeadlineLabel: 'Lab Process Isolation · Đã nộp (Giả lập)',
  },
  {
    code: 'IT3020',
    titleVi: 'Toán rời rạc',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 92,
    syntheticInstructor: 'PGS. Đỗ Thu Hà (Giả lập)',
    nextDeadlineLabel: 'Ôn tập cuối kỳ (Giả lập)',
  },
  {
    code: 'IT3110',
    titleVi: 'Lập trình hướng đối tượng',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 70,
    syntheticInstructor: 'TS. Nguyễn Đức Huy (Giả lập)',
    nextDeadlineLabel: 'Thiết kế mẫu BFF Adapter (Giả lập)',
  },
  {
    code: 'IT3170',
    titleVi: 'Thuật toán ứng dụng',
    credits: 2,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 60,
    syntheticInstructor: 'ThS. Bùi Quang Minh (Giả lập)',
    nextDeadlineLabel: 'Chấm bài thực hành tuần 10',
  },
  {
    code: 'IT4082',
    titleVi: 'Kỹ thuật phần mềm',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 81,
    syntheticInstructor: 'TS. Vũ Minh Tuấn (Giả lập)',
    nextDeadlineLabel: 'Rà soát kiến trúc phân tầng',
  },
  {
    code: 'IT2000',
    titleVi: 'Nhập môn Công nghệ thông tin và Truyền thông',
    credits: 2,
    department: 'SoICT',
    semester: '2025.1 (Giả lập)',
    syntheticProgressPct: 100,
    syntheticInstructor: 'TS. Hoàng Gia Bảo (Giả lập)',
    nextDeadlineLabel: 'Hoàn thành',
  },
  {
    code: 'IT4240',
    titleVi: 'An toàn hệ thống thông tin',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 54,
    syntheticInstructor: 'TS. Trần Quốc Việt (Giả lập)',
    nextDeadlineLabel: 'Phân tích kiểm soát truy cập RBAC',
  },
  {
    code: 'IT4260',
    titleVi: 'Pháp chứng số và điều tra mạng',
    credits: 3,
    department: 'SoICT',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 45,
    syntheticInstructor: 'ThS. Đặng Bảo Ngọc (Giả lập)',
    nextDeadlineLabel: 'Phân tích log đã lọc',
  },
  {
    code: 'IT4593',
    titleVi: 'Nhập môn kỹ thuật truyền thông',
    credits: 2,
    department: 'SoICT',
    semester: '2025.2 (Giả lập)',
    syntheticProgressPct: 100,
    syntheticInstructor: 'TS. Ngô Thanh Tùng (Giả lập)',
    nextDeadlineLabel: 'Hoàn thành',
  },
  {
    code: 'JP3110',
    titleVi: 'Tiếng Nhật chuyên ngành CNTT',
    credits: 3,
    department: 'SOFL / HEDSPI',
    semester: '2026.1 (Giả lập)',
    syntheticProgressPct: 75,
    syntheticInstructor: 'ThS. Nguyễn Mai Phương (Giả lập)',
    nextDeadlineLabel: 'Đọc hiểu tài liệu kỹ thuật',
  },
];

export const SYNTHETIC_GRADES: SyntheticGradeRow[] = [
  {
    code: 'IT4015',
    titleVi: 'Nhập môn An toàn thông tin',
    credits: 3,
    midtermSynthetic: 8.5,
    finalSynthetic: 9.0,
    letterSynthetic: 'A',
  },
  {
    code: 'IT3080',
    titleVi: 'Mạng máy tính',
    credits: 3,
    midtermSynthetic: 8.0,
    finalSynthetic: 8.5,
    letterSynthetic: 'B+',
  },
  {
    code: 'IT3070',
    titleVi: 'Nguyên lý hệ điều hành',
    credits: 3,
    midtermSynthetic: 7.5,
    finalSynthetic: 8.0,
    letterSynthetic: 'B',
  },
  {
    code: 'IT3020',
    titleVi: 'Toán rời rạc',
    credits: 3,
    midtermSynthetic: 9.0,
    finalSynthetic: 9.5,
    letterSynthetic: 'A+',
  },
  {
    code: 'JP3110',
    titleVi: 'Tiếng Nhật chuyên ngành CNTT',
    credits: 3,
    midtermSynthetic: 8.0,
    finalSynthetic: 8.5,
    letterSynthetic: 'B+',
  },
];

export const SYNTHETIC_SCHEDULE: SyntheticScheduleSlot[] = [
  {
    day: 'Thứ Hai',
    timeRange: '08:25 – 10:05',
    courseCode: 'IT4015',
    courseTitle: 'Nhập môn An toàn thông tin',
    roomSynthetic: 'B1-304 (Giả lập)',
  },
  {
    day: 'Thứ Ba',
    timeRange: '12:30 – 14:55',
    courseCode: 'IT3080',
    courseTitle: 'Mạng máy tính',
    roomSynthetic: 'D3-201 (Giả lập)',
  },
  {
    day: 'Thứ Tư',
    timeRange: '09:20 – 11:45',
    courseCode: 'IT4082',
    courseTitle: 'Kỹ thuật phần mềm',
    roomSynthetic: 'TC-405 (Giả lập)',
  },
  {
    day: 'Thứ Năm',
    timeRange: '14:10 – 16:40',
    courseCode: 'JP3110',
    courseTitle: 'Tiếng Nhật chuyên ngành CNTT',
    roomSynthetic: 'D6-102 (Giả lập)',
  },
];

export const PUBLIC_LIBRARY_CATALOG: PublicBookMetadata[] = [
  {
    id: 'bk-stallings-sec',
    title: 'Cryptography and Network Security: Principles and Practice',
    authors: 'William Stallings',
    publisherYear: 'Pearson · 8th Ed.',
    courseCode: 'IT4015',
    accessTier: 'PUBLIC_CATALOG',
    availabilityLabel: 'Có bản đọc tại chỗ (Mô phỏng)',
  },
  {
    id: 'bk-kurose-net',
    title: 'Computer Networking: A Top-Down Approach',
    authors: 'James F. Kurose, Keith W. Ross',
    publisherYear: 'Pearson · 8th Ed.',
    courseCode: 'IT3080',
    accessTier: 'PUBLIC_CATALOG',
    availabilityLabel: 'Có bản đọc số (Mô phỏng)',
  },
  {
    id: 'bk-silberschatz-os',
    title: 'Operating System Concepts',
    authors: 'Abraham Silberschatz, Peter B. Galvin, Greg Gagne',
    publisherYear: 'Wiley · 10th Ed.',
    courseCode: 'IT3070',
    accessTier: 'PUBLIC_CATALOG',
    availabilityLabel: 'Có bản đọc tại chỗ (Mô phỏng)',
  },
  {
    id: 'bk-richer-oauth',
    title: 'OAuth 2 in Action',
    authors: 'Justin Richer, Antonio Sanso',
    publisherYear: 'Manning · 2017',
    courseCode: 'IT4240',
    accessTier: 'TEACHING_RESOURCE',
    availabilityLabel: 'Tài liệu giảng dạy (TEACHER/ADMIN)',
  },
  {
    id: 'bk-nist-800-63',
    title: 'NIST Special Publication 800-63B: Digital Identity Guidelines',
    authors: 'National Institute of Standards and Technology',
    publisherYear: 'NIST · Public Standard',
    courseCode: 'IT4015',
    accessTier: 'RESTRICTED_LAB',
    availabilityLabel: 'Hồ sơ lab hạn chế (ADMIN)',
  },
];

export const SYNTHETIC_VISUALIZER_SESSIONS: SafeSessionMetadataFixture[] = [
  {
    appId: 'student-portal',
    appName: 'Student Portal',
    origin: 'https://student.hust-sso.test',
    status: 'active',
    observedAtUtc: '2026-12-11T13:45:00Z',
    tokenKind: 'Access Token',
    verificationState: 'valid',
    expiryState: 'current',
    expiresAtUtc: '2026-12-11T13:48:00Z',
  },
  {
    appId: 'elearning',
    appName: 'E-Learning',
    origin: 'https://elearning.hust-sso.test',
    status: 'inactive',
    observedAtUtc: '2026-12-11T13:45:00Z',
    tokenKind: 'None',
    verificationState: 'unknown',
    expiryState: 'unknown',
    expiresAtUtc: null,
  },
  {
    appId: 'digital-library',
    appName: 'Digital Library',
    origin: 'https://library.hust-sso.test',
    status: 'unknown',
    observedAtUtc: '2026-12-11T13:45:00Z',
    tokenKind: 'None',
    verificationState: 'unknown',
    expiryState: 'unknown',
    expiresAtUtc: null,
  },
];
