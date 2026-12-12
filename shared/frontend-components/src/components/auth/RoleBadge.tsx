import React from 'react';
import { BookOpenCheck, GraduationCap, ShieldCheck } from 'lucide-react';
import type { UserRole } from '../../fixtures/academicFixtures';
import { Badge, type BadgeTone } from '../data/Badge';

export interface RoleBadgeProps {
  userRole: UserRole;
  className?: string;
}

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    tone: BadgeTone;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  }
> = {
  STUDENT: {
    label: 'STUDENT · Sinh viên',
    tone: 'info',
    Icon: GraduationCap,
  },
  TEACHER: {
    label: 'TEACHER · Giảng viên',
    tone: 'accent',
    Icon: BookOpenCheck,
  },
  ADMIN: {
    label: 'ADMIN · Quản trị lab',
    tone: 'warning',
    Icon: ShieldCheck,
  },
};

export function RoleBadge({ userRole, className = '' }: RoleBadgeProps) {
  const meta = ROLE_META[userRole];
  const Icon = meta.Icon;
  return (
    <Badge
      tone={meta.tone}
      icon={<Icon size={14} strokeWidth={1.75} />}
      className={className}
      data-user-role={userRole}
    >
      {meta.label}
    </Badge>
  );
}
