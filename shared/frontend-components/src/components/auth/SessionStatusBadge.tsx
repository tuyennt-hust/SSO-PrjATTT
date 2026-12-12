import React from 'react';
import {
  CheckCircle2,
  Clock3,
  HelpCircle,
  MinusCircle,
} from 'lucide-react';
import type { SessionStatusValue } from '../../fixtures/academicFixtures';
import { Badge, type BadgeTone } from '../data/Badge';

export interface SessionStatusBadgeProps {
  status: SessionStatusValue;
  labelOverride?: string;
  className?: string;
}

const SESSION_META: Record<
  SessionStatusValue,
  {
    label: string;
    tone: BadgeTone;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  }
> = {
  active: {
    label: 'Phiên hoạt động (active)',
    tone: 'success',
    Icon: CheckCircle2,
  },
  inactive: {
    label: 'Chưa có phiên (inactive)',
    tone: 'neutral',
    Icon: MinusCircle,
  },
  unknown: {
    label: 'Không xác định (unknown)',
    tone: 'warning',
    Icon: HelpCircle,
  },
  expired: {
    label: 'Phiên hết hạn (expired)',
    tone: 'error',
    Icon: Clock3,
  },
};

export function SessionStatusBadge({
  status,
  labelOverride,
  className = '',
}: SessionStatusBadgeProps) {
  const meta = SESSION_META[status];
  const Icon = meta.Icon;
  return (
    <Badge
      tone={meta.tone}
      icon={<Icon size={14} strokeWidth={1.75} />}
      className={className}
      data-session-status={status}
    >
      {labelOverride ?? meta.label}
    </Badge>
  );
}
