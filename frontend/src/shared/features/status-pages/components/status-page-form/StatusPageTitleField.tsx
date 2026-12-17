import type { FieldError, UseFormRegister } from 'react-hook-form';
import { CircleAlert } from 'lucide-react';
import {
  FORM_ERROR_CLASSES,
  FORM_LABEL_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';
import type { StatusPageFormValues } from '../../schemas';

interface StatusPageTitleFieldProps {
  readonly register: UseFormRegister<StatusPageFormValues>;
  readonly error?: FieldError;
}

export function StatusPageTitleField({
  register,
  error,
}: StatusPageTitleFieldProps) {
  return (
    <div>
      <label htmlFor="status-page-title" className={FORM_LABEL_CLASSES}>
        Title
      </label>
      <input
        id="status-page-title"
        type="text"
        autoComplete="off"
        placeholder="Acme Status"
        {...register('title')}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'status-page-title-error' : undefined}
        className={formInputClasses(Boolean(error))}
      />
      {error ? (
        <p
          id="status-page-title-error"
          role="alert"
          className={FORM_ERROR_CLASSES}
        >
          <CircleAlert
            aria-hidden="true"
            size={13}
            strokeWidth={2}
            className="mt-0.5 shrink-0"
          />
          {error.message}
        </p>
      ) : null}
    </div>
  );
}
