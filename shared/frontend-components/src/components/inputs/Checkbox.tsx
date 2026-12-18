import React, { useId } from 'react';

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  description?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, description, id, className = '', ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-desc` : undefined;

  return (
    <div className={className}>
      <label className="hust-checkbox-row" htmlFor={inputId}>
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="hust-checkbox-input"
          aria-describedby={descriptionId}
          {...rest}
        />
        <span className="hust-checkbox-text">{label}</span>
      </label>
      {description ? (
        <p id={descriptionId} className="hust-field-hint" style={{ marginLeft: '26px' }}>
          {description}
        </p>
      ) : null}
    </div>
  );
});
