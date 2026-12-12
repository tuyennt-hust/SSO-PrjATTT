import React from 'react';

export interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  note?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function MetricCard({
  label,
  value,
  note,
  icon,
  className = '',
}: MetricCardProps) {
  return (
    <div className={`hust-metric-card ${className}`.trim()}>
      <div className="hust-metric-top">
        <span>{label}</span>
        {icon ? <span aria-hidden="true">{icon}</span> : null}
      </div>
      <div className="hust-metric-value">{value}</div>
      {note ? <div className="hust-metric-note">{note}</div> : null}
    </div>
  );
}
