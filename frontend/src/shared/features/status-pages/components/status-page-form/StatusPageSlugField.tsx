import type { FieldError, UseFormRegister } from 'react-hook-form';
import { CircleAlert } from 'lucide-react';
import {
  FORM_ERROR_CLASSES,
  FORM_HELPER_CLASSES,
  FORM_LABEL_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';
import type { StatusPageFormValues } from '../../schemas';

interface StatusPageSlugFieldProps {
  readonly register: UseFormRegister<StatusPageFormValues>;
  readonly error?: FieldError;
}

export function StatusPageSlugField({
  register,
  error,
}: StatusPageSlugFieldProps) {
  return (
    <div>
      <label htmlFor="status-page-slug" className={FORM_LABEL_CLASSES}>
        Slug
      </label>
      <input
        id="status-page-slug"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="acme-status"
        {...register('slug')}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? 'status-page-slug-error' : 'status-page-slug-helper'
        }
        className={formInputClasses(Boolean(error), 'font-mono text-[12.5px]')}
      />
      {error ? (
        <p
          id="status-page-slug-error"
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
        <p id="status-page-slug-helper" className={FORM_HELPER_CLASSES}>
          Public URL path: /status/&lt;slug&gt;. Lowercase letters, numbers and
          hyphens only.
        </p>
      )}
    </div>
  );
}
