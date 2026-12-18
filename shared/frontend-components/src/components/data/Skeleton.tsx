export interface SkeletonProps {
  width?: string;
  height?: string;
  lines?: number;
  className?: string;
}

export function Skeleton({
  width = '100%',
  height = '16px',
  lines = 1,
  className = '',
}: SkeletonProps) {
  if (lines <= 1) {
    return (
      <span
        className={`hust-skeleton ${className}`.trim()}
        style={{ width, height }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <span
          key={index}
          className={`hust-skeleton ${className}`.trim()}
          style={{
            width: index === lines - 1 ? '72%' : width,
            height,
          }}
        />
      ))}
    </div>
  );
}
