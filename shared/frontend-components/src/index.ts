import './styles/global.css';

// Design Tokens
export { designTokens, type DesignTokens } from './tokens/tokens';

// Themes & App Identities
export {
  APP_IDENTITIES,
  OFFICIAL_HUST_REFERENCES,
  SIMULATION_DISCLAIMER,
  getAppIdentity,
  type AppIdentityConfig,
  type AppIdentityId,
  type AppNavItem,
} from './themes/appIdentities';
export {
  ThemeProvider,
  useAppTheme,
  type ThemeContextValue,
  type ThemeProviderProps,
} from './themes/ThemeProvider';

// Layout Primitives
export { AppShell, type AppShellProps } from './components/layout/AppShell';
export { AppHeader, type AppHeaderProps } from './components/layout/AppHeader';
export { Sidebar, type SidebarProps } from './components/layout/Sidebar';
export {
  MobileNavigation,
  type MobileNavigationProps,
} from './components/layout/MobileNavigation';
export { PageHeader, type PageHeaderProps } from './components/layout/PageHeader';
export {
  Breadcrumb,
  type BreadcrumbItem,
  type BreadcrumbProps,
} from './components/layout/Breadcrumb';
export { AppIdentity, type AppIdentityProps } from './components/layout/AppIdentity';

// Input Primitives
export {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from './components/inputs/Button';
export { Input, type InputProps } from './components/inputs/Input';
export {
  Select,
  type SelectOption,
  type SelectProps,
} from './components/inputs/Select';
export { Checkbox, type CheckboxProps } from './components/inputs/Checkbox';
export { SearchInput, type SearchInputProps } from './components/inputs/SearchInput';
export {
  FormField,
  type FormFieldProps,
  type FormFieldRenderProps,
} from './components/inputs/FormField';

// Data Display Primitives
export { Card, type CardProps } from './components/data/Card';
export { MetricCard, type MetricCardProps } from './components/data/MetricCard';
export { Badge, type BadgeProps, type BadgeTone } from './components/data/Badge';
export { Table, type TableColumn, type TableProps } from './components/data/Table';
export { EmptyState, type EmptyStateProps } from './components/data/EmptyState';
export { LoadingState, type LoadingStateProps } from './components/data/LoadingState';
export { ErrorState, type ErrorStateProps } from './components/data/ErrorState';
export { Skeleton, type SkeletonProps } from './components/data/Skeleton';

// Feedback Primitives
export { Alert, type AlertProps, type AlertTone } from './components/feedback/Alert';
export {
  Dialog,
  Modal,
  type DialogProps,
  type ModalProps,
} from './components/feedback/Dialog';
export {
  ConfirmationDialog,
  type ConfirmationDialogProps,
} from './components/feedback/ConfirmationDialog';
export {
  ToastProvider,
  ToastViewport,
  useToast,
  type ToastContextValue,
  type ToastItem,
  type ToastProviderProps,
  type ToastViewportProps,
} from './components/feedback/Toast';

// Auth UI Primitives (props & callbacks only, zero auth logic or token storage)
export {
  SessionStatusBadge,
  type SessionStatusBadgeProps,
} from './components/auth/SessionStatusBadge';
export { RoleBadge, type RoleBadgeProps } from './components/auth/RoleBadge';
export {
  SignedInUserSummary,
  type SignedInUserSummaryProps,
} from './components/auth/SignedInUserSummary';
export { LoginAction, type LoginActionProps } from './components/auth/LoginAction';
export {
  LocalLogoutAction,
  type LocalLogoutActionProps,
} from './components/auth/LocalLogoutAction';
export {
  SsoLogoutAction,
  type SsoLogoutActionProps,
} from './components/auth/SsoLogoutAction';
export {
  SessionExpiredState,
  type SessionExpiredStateProps,
} from './components/auth/SessionExpiredState';
export {
  IdpUnavailableState,
  type IdpUnavailableStateProps,
} from './components/auth/IdpUnavailableState';
export {
  ForbiddenState,
  type ForbiddenStateProps,
} from './components/auth/ForbiddenState';

// BFF Session & CSRF Client (memory-only CSRF proof, zero token storage)
export {
  BffHttpError,
  bffFetch,
  bffGet,
  bffPost,
  fetchBffSession,
  getMemoryCsrfProof,
  readXsrfCookie,
  resolveCsrfProof,
  setMemoryCsrfProof,
  type BffFetchOptions,
  type CsrfProof,
} from './bff/bffClient';
export {
  useBffSession,
  type BffSessionErrorInfo,
  type UseBffSessionOptions,
  type UseBffSessionResult,
} from './bff/useBffSession';
export {
  SESSION_STATE_TO_BADGE,
  type BffErrorPayload,
  type BffLogoutResponse,
  type BffSessionResponse,
  type BffSessionState,
  type BffUserSummary,
} from './bff/types';

// Labeled Synthetic Academic Fixtures
export {
  HUST_COURSE_FIXTURES,
  PUBLIC_LIBRARY_CATALOG,
  SYNTHETIC_GRADES,
  SYNTHETIC_SCHEDULE,
  SYNTHETIC_USERS,
  SYNTHETIC_VISUALIZER_SESSIONS,
  type PublicBookMetadata,
  type SafeSessionMetadataFixture,
  type SessionStatusValue,
  type SyntheticCourse,
  type SyntheticGradeRow,
  type SyntheticScheduleSlot,
  type UserRole,
} from './fixtures/academicFixtures';

export { PublicEntry } from './components/layout/PublicEntry';
export { BusinessPortal, Records, roleNames, type BusinessView } from './components/layout/BusinessPortal';
