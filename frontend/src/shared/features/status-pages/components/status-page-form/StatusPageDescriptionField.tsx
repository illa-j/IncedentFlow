import type { FieldError, UseFormRegister } from 'react-hook-form';
import { CircleAlert } from 'lucide-react';
import {
  FORM_ERROR_CLASSES,
  FORM_HELPER_CLASSES,
  FORM_LABEL_CLASSES,
  FORM_TEXTAREA_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';
import type { StatusPageFormValues } from '../../schemas';

interface StatusPageDescriptionFieldProps {
  readonly register: UseFormRegister<StatusPageFormValues>;
  readonly error?: FieldError;
}

export function StatusPageDescriptionField({
  register,
  error,
}: StatusPageDescriptionFieldProps) {
  return (
    <div>
      <label htmlFor="status-page-description" className={FORM_LABEL_CLASSES}>
        Description (optional)
      </label>
      <textarea
        id="status-page-description"
        placeholder="Current availability and incident updates for Acme services."
        {...register('description')}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error
            ? 'status-page-description-error'
            : 'status-page-description-helper'
        }
        className={formInputClasses(Boolean(error), FORM_TEXTAREA_CLASSES)}
      />
      {error ? (
        <p
          id="status-page-description-error"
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
      ) : (
        <p id="status-page-description-helper" className={FORM_HELPER_CLASSES}>
          Shown below the title on the public page.
        </p>
      )}
    </div>
  );
}
