'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, Loader2 } from 'lucide-react';
import { ApiError } from '@/shared/lib/api-client';
import {
  FORM_ALERT_CLASSES,
  FORM_ERROR_CLASSES,
  FORM_HELPER_CLASSES,
  FORM_LABEL_CLASSES,
  FORM_PRIMARY_BUTTON_CLASSES,
  FORM_SUCCESS_CLASSES,
  FORM_TEXTAREA_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';
import { cx } from '@/shared/lib/cx';
import { useAddIncidentUpdate } from '../hooks';
import {
  incidentUpdateFormSchema,
  type IncidentStatus,
  type IncidentUpdateFormValues,
} from '../schemas';
import { incidentStatusLabel } from './IncidentBadges';

interface IncidentUpdateFormProps {
  readonly incidentId: string;
  readonly currentStatus: IncidentStatus;
}

const STATUS_OPTIONS: readonly IncidentStatus[] = [
  'investigating',
  'identified',
  'monitoring',
  'resolved',
];

const DEFAULT_VALUES: IncidentUpdateFormValues = {
  message: '',
  status: '',
};

export function IncidentUpdateForm({
  incidentId,
  currentStatus,
}: IncidentUpdateFormProps) {
  const mutation = useAddIncidentUpdate(incidentId);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const isResolved = currentStatus === 'resolved';

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<IncidentUpdateFormValues>({
    resolver: zodResolver(incidentUpdateFormSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const onSubmit = async (values: IncidentUpdateFormValues) => {
    setSuccess(false);
    setServerError(null);
    mutation.reset();
    const message = values.message.trim();
    const status = values.status || undefined;
    try {
      await mutation.mutateAsync({
        message: message || undefined,
        status,
      });
      setSuccess(true);
      reset(DEFAULT_VALUES);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors.message) {
          setError('message', {
            type: 'server',
            message: error.fieldErrors.message,
          });
        }
        if (error.fieldErrors.status) {
          setError('status', {
            type: 'server',
            message: error.fieldErrors.status,
          });
        }
        setServerError(error.message);
      } else {
        setServerError('Something went wrong. Please try again.');
      }
    }
  };

  const pending = mutation.isPending || isSubmitting;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      aria-busy={pending ? true : undefined}
      className="space-y-4"
    >
      {success ? (
        <p role="status" className={FORM_SUCCESS_CLASSES}>
          Incident updated.
        </p>
      ) : null}
      {serverError ? (
        <p role="alert" className={FORM_ALERT_CLASSES}>
          {serverError}
        </p>
      ) : null}

      <div>
        <label htmlFor="incident-update-status" className={FORM_LABEL_CLASSES}>
          New status
        </label>
        <select
          id="incident-update-status"
          disabled={isResolved}
          {...register('status')}
          aria-invalid={errors.status ? true : undefined}
          aria-describedby={
            errors.status
              ? 'incident-update-status-error'
              : 'incident-update-status-helper'
          }
          className={formInputClasses(
            Boolean(errors.status),
            'disabled:opacity-60',
          )}
        >
          <option value="">Keep current status</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {incidentStatusLabel(status)}
            </option>
          ))}
        </select>
        {errors.status ? (
          <p
            id="incident-update-status-error"
            role="alert"
            className={FORM_ERROR_CLASSES}
          >
            <CircleAlert
              aria-hidden="true"
              size={13}
              strokeWidth={2}
              className="mt-0.5 shrink-0"
            />
            {errors.status.message}
          </p>
        ) : (
          <p id="incident-update-status-helper" className={FORM_HELPER_CLASSES}>
            {isResolved
              ? 'Resolved incidents cannot be reopened; you can still add a postmortem note.'
              : 'Optional — choose the new incident status.'}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="incident-update-message" className={FORM_LABEL_CLASSES}>
          Message
        </label>
        <textarea
          id="incident-update-message"
          placeholder="Share what changed or what the team is doing next…"
          {...register('message')}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={
            errors.message ? 'incident-update-message-error' : undefined
          }
          className={formInputClasses(
            Boolean(errors.message),
            FORM_TEXTAREA_CLASSES,
          )}
        />
        {errors.message ? (
          <p
            id="incident-update-message-error"
            role="alert"
            className={FORM_ERROR_CLASSES}
          >
            <CircleAlert
              aria-hidden="true"
              size={13}
              strokeWidth={2}
              className="mt-0.5 shrink-0"
            />
            {errors.message.message}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={pending}
        className={cx(FORM_PRIMARY_BUTTON_CLASSES, 'sm:w-auto sm:px-6')}
      >
        {pending ? (
          <>
            <Loader2
              aria-hidden="true"
              size={15}
              strokeWidth={2}
              className="animate-spin"
            />
            Posting update…
          </>
        ) : (
          'Post update'
        )}
      </button>
    </form>
  );
}
