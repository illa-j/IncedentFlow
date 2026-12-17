'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, Loader2 } from 'lucide-react';
import { ApiError } from '@/shared/lib/api-client';
import { cx } from '@/shared/lib/cx';
import { formatInterval } from '@/shared/lib/format';
import {
  FORM_ALERT_CLASSES,
  FORM_ERROR_CLASSES,
  FORM_HELPER_CLASSES,
  FORM_LABEL_CLASSES,
  FORM_PRIMARY_BUTTON_CLASSES,
  FORM_SECONDARY_BUTTON_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';
import { useUpdateMonitor } from '../hooks';
import {
  updateMonitorSchema,
  type Monitor,
  type UpdateMonitorValues,
} from '../schemas';

const BASE_INTERVAL_OPTIONS = [
  { value: 30, label: '30 seconds' },
  { value: 60, label: '1 minute' },
  { value: 120, label: '2 minutes' },
  { value: 300, label: '5 minutes' },
] as const;

const SERVER_FIELD_MAP: Readonly<Record<string, keyof UpdateMonitorValues>> = {
  name: 'name',
  url: 'url',
  expected_status: 'expected_status',
  interval_seconds: 'interval_seconds',
  timeout_seconds: 'timeout_seconds',
  failure_threshold: 'failure_threshold',
  is_active: 'is_active',
};

interface EditMonitorFormProps {
  readonly monitor: Monitor;
  readonly onCancel: () => void;
  readonly onUpdated: (monitor: Monitor) => void;
}

export function EditMonitorForm({
  monitor,
  onCancel,
  onUpdated,
}: EditMonitorFormProps) {
  const mutation = useUpdateMonitor(monitor.id);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateMonitorValues>({
    resolver: zodResolver(updateMonitorSchema),
    defaultValues: {
      name: monitor.name,
      url: monitor.url,
      expected_status: monitor.expected_status,
      interval_seconds: monitor.interval_seconds,
      timeout_seconds: monitor.timeout_seconds,
      failure_threshold: monitor.failure_threshold,
      is_active: monitor.is_active,
    },
  });

  const intervalOptions = BASE_INTERVAL_OPTIONS.some(
    (option) => option.value === monitor.interval_seconds,
  )
    ? [...BASE_INTERVAL_OPTIONS]
    : [
        ...BASE_INTERVAL_OPTIONS,
        {
          value: monitor.interval_seconds,
          label: formatInterval(monitor.interval_seconds),
        },
      ].sort((left, right) => left.value - right.value);

  const onSubmit = async (values: UpdateMonitorValues) => {
    setServerError(null);
    mutation.reset();
    try {
      const updated = await mutation.mutateAsync(values);
      onUpdated(updated);
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldEntries = Object.entries(error.fieldErrors);
        let mappedField = false;
        for (const [field, message] of fieldEntries) {
          const formField = SERVER_FIELD_MAP[field];
          if (formField) {
            mappedField = true;
            setError(formField, { type: 'server', message });
          }
        }
        const fieldMessages = new Set(
          fieldEntries.map(([, message]) => message),
        );
        if (!mappedField || fieldEntries.length === 0) {
          setServerError(error.message);
        } else if (fieldMessages.has(error.message)) {
          setServerError(
            'Could not update monitor. Please fix the highlighted field and try again.',
          );
        } else {
          setServerError(error.message);
        }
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
      {serverError ? (
        <div role="alert" className={FORM_ALERT_CLASSES}>
          {serverError}
        </div>
      ) : null}

      <div>
        <label htmlFor="edit-monitor-name" className={FORM_LABEL_CLASSES}>
          Name
        </label>
        <input
          id="edit-monitor-name"
          type="text"
          autoComplete="off"
          {...register('name')}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'edit-monitor-name-error' : undefined}
          className={formInputClasses(Boolean(errors.name))}
        />
        {errors.name ? (
          <p
            id="edit-monitor-name-error"
            role="alert"
            className={FORM_ERROR_CLASSES}
          >
            <CircleAlert
              aria-hidden="true"
              size={13}
              strokeWidth={2}
              className="mt-0.5 shrink-0"
            />
            {errors.name.message}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="edit-monitor-url" className={FORM_LABEL_CLASSES}>
          URL
        </label>
        <input
          id="edit-monitor-url"
          type="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          {...register('url')}
          aria-invalid={errors.url ? true : undefined}
          aria-describedby={
            errors.url ? 'edit-monitor-url-error' : 'edit-monitor-url-helper'
          }
          className={formInputClasses(
            Boolean(errors.url),
            'font-mono text-[12.5px]',
          )}
        />
        {errors.url ? (
          <p
            id="edit-monitor-url-error"
            role="alert"
            className={FORM_ERROR_CLASSES}
          >
            <CircleAlert
              aria-hidden="true"
              size={13}
              strokeWidth={2}
              className="mt-0.5 shrink-0"
            />
            {errors.url.message}
          </p>
        ) : (
          <p id="edit-monitor-url-helper" className={FORM_HELPER_CLASSES}>
            Public http(s) URLs only. Private and local network targets are
            blocked.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="edit-monitor-expected-status"
            className={FORM_LABEL_CLASSES}
          >
            Expected status
          </label>
          <input
            id="edit-monitor-expected-status"
            type="number"
            inputMode="numeric"
            min={100}
            max={599}
            {...register('expected_status', { valueAsNumber: true })}
            aria-invalid={errors.expected_status ? true : undefined}
            aria-describedby={
              errors.expected_status
                ? 'edit-monitor-expected-status-error'
                : undefined
            }
            className={formInputClasses(Boolean(errors.expected_status))}
          />
          {errors.expected_status ? (
            <p
              id="edit-monitor-expected-status-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.expected_status.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="edit-monitor-interval" className={FORM_LABEL_CLASSES}>
            Check interval
          </label>
          <select
            id="edit-monitor-interval"
            {...register('interval_seconds', { valueAsNumber: true })}
            aria-invalid={errors.interval_seconds ? true : undefined}
            aria-describedby={
              errors.interval_seconds
                ? 'edit-monitor-interval-error'
                : undefined
            }
            className={formInputClasses(Boolean(errors.interval_seconds))}
          >
            {intervalOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.interval_seconds ? (
            <p
              id="edit-monitor-interval-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.interval_seconds.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="edit-monitor-timeout" className={FORM_LABEL_CLASSES}>
            Timeout (seconds)
          </label>
          <input
            id="edit-monitor-timeout"
            type="number"
            inputMode="numeric"
            min={1}
            max={30}
            {...register('timeout_seconds', { valueAsNumber: true })}
            aria-invalid={errors.timeout_seconds ? true : undefined}
            aria-describedby={
              errors.timeout_seconds ? 'edit-monitor-timeout-error' : undefined
            }
            className={formInputClasses(Boolean(errors.timeout_seconds))}
          />
          {errors.timeout_seconds ? (
            <p
              id="edit-monitor-timeout-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.timeout_seconds.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="edit-monitor-threshold"
            className={FORM_LABEL_CLASSES}
          >
            Failure threshold
          </label>
          <input
            id="edit-monitor-threshold"
            type="number"
            inputMode="numeric"
            min={1}
            max={10}
            {...register('failure_threshold', { valueAsNumber: true })}
            aria-invalid={errors.failure_threshold ? true : undefined}
            aria-describedby={
              errors.failure_threshold
                ? 'edit-monitor-threshold-error'
                : 'edit-monitor-threshold-helper'
            }
            className={formInputClasses(Boolean(errors.failure_threshold))}
          />
          {errors.failure_threshold ? (
            <p
              id="edit-monitor-threshold-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.failure_threshold.message}
            </p>
          ) : (
            <p
              id="edit-monitor-threshold-helper"
              className={FORM_HELPER_CLASSES}
            >
              Consecutive failures before opening an incident.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-zinc-800/80 bg-[#0b0b0e] px-3.5 py-3">
        <input
          id="edit-monitor-active"
          type="checkbox"
          {...register('is_active')}
          className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
        />
        <label htmlFor="edit-monitor-active" className="min-w-0">
          <span className="block text-[12.5px] font-medium text-zinc-200">
            Monitoring active
          </span>
          <span className="mt-0.5 block text-[11.5px] leading-4 text-zinc-400">
            Paused monitors keep their history but skip scheduled checks.
          </span>
        </label>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-zinc-800/70 pt-5">
        <button
          type="submit"
          disabled={pending}
          className={FORM_PRIMARY_BUTTON_CLASSES}
        >
          {pending ? (
            <>
              <Loader2
                aria-hidden="true"
                size={15}
                strokeWidth={2}
                className="animate-spin"
              />
              Saving changes…
            </>
          ) : (
            'Save changes'
          )}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className={cx(FORM_SECONDARY_BUTTON_CLASSES)}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
