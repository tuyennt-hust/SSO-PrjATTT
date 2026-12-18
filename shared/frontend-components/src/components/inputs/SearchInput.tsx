import React from 'react';
import { Search, X } from 'lucide-react';

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  value: string;
  onValueChange: (next: string) => void;
  clearLabel?: string;
}

export function SearchInput({
  value,
  onValueChange,
  clearLabel = 'Xóa từ khóa tìm kiếm',
  placeholder = 'Tìm kiếm…',
  className = '',
  ...rest
}: SearchInputProps) {
  return (
    <div className={`hust-search-wrap ${className}`.trim()}>
      <span className="hust-search-icon" aria-hidden="true">
        <Search size={16} strokeWidth={1.75} />
      </span>
      <input
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        className="hust-control hust-search-input"
        {...rest}
      />
      {value.length > 0 ? (
        <button
          type="button"
          className="hust-search-clear"
          aria-label={clearLabel}
          onClick={() => onValueChange('')}
        >
          <X size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
