import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

export interface FormFieldRenderProps {
  id: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  required?: boolean;
}

export interface FormFieldProps {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children:
    | React.ReactElement<Record<string, unknown>>
    | ((props: FormFieldRenderProps) => React.ReactNode);
}

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  className = '',
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  const renderProps: FormFieldRenderProps = {
    id: fieldId,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    required: required || undefined,
  };

  return (
    <div className={`hust-field ${className}`.trim()}>
      <label className="hust-field-label" htmlFor={fieldId}>
        <span>{label}</span>
        {required ? (
          <span className="hust-field-required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {typeof children === 'function'
        ? children(renderProps)
        : React.cloneElement(children, renderProps as unknown as Record<string, unknown>)}

      {hint ? (
        <p id={hintId} className="hust-field-hint">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="hust-field-error" role="alert">
          <AlertCircle size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
