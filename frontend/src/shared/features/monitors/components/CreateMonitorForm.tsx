'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react';
import { ApiError } from '@/shared/lib/api-client';
import { cx } from '@/shared/lib/cx';
import {
  FORM_ALERT_CLASSES,
  FORM_ERROR_CLASSES,
  FORM_HELPER_CLASSES,
  FORM_LABEL_CLASSES,
  FORM_PRIMARY_BUTTON_CLASSES,
  FORM_SECONDARY_BUTTON_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';
import { useCreateMonitor } from '../hooks';
import {
  createMonitorSchema,
  type CreateMonitorValues,
  type Monitor,
} from '../schemas';

const DEFAULT_VALUES: CreateMonitorValues = {
  name: '',
  url: '',
  expected_status: 200,
  interval_seconds: 60,
  timeout_seconds: 10,
  failure_threshold: 2,
};

const SERVER_FIELD_MAP: Readonly<Record<string, keyof CreateMonitorValues>> = {
  name: 'name',
  url: 'url',
  expected_status: 'expected_status',
  interval_seconds: 'interval_seconds',
  timeout_seconds: 'timeout_seconds',
  failure_threshold: 'failure_threshold',
};

const INTERVAL_OPTIONS = [
  { value: 30, label: '30 seconds' },
  { value: 60, label: '1 minute' },
  { value: 120, label: '2 minutes' },
  { value: 300, label: '5 minutes' },
] as const;

interface CreateMonitorFormProps {
  readonly onClose: () => void;
}

export function CreateMonitorForm({ onClose }: CreateMonitorFormProps) {
  const mutation = useCreateMonitor();
  const [created, setCreated] = useState<Monitor | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (created) successHeadingRef.current?.focus();
  }, [created]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateMonitorValues>({
    resolver: zodResolver(createMonitorSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const onSubmit = async (values: CreateMonitorValues) => {
    setServerError(null);
    mutation.reset();
    try {
      const monitor = await mutation.mutateAsync(values);
      setCreated(monitor);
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
            'Could not create monitor. Please fix the highlighted field and try again.',
          );
        } else {
          setServerError(error.message);
        }
      } else {
        setServerError('Something went wrong. Please try again.');
      }
    }
  };

  const handleCreateAnother = () => {
    setCreated(null);
    setServerError(null);
    mutation.reset();
    reset(DEFAULT_VALUES);
  };

  const pending = mutation.isPending || isSubmitting;

  if (created) {
    return (
      <div role="status" aria-live="polite" className="space-y-5">
        <div className="flex flex-col items-start">
          <span
            aria-hidden="true"
            className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300"
          >
            <CheckCircle2 size={20} strokeWidth={1.8} />
          </span>
          <h3
            ref={successHeadingRef}
            tabIndex={-1}
            className="mt-4 text-[17px] font-semibold tracking-[-0.02em] text-zinc-50 outline-none"
          >
            Monitor created.
          </h3>
          <p className="mt-1.5 text-[13px] leading-6 text-zinc-400">
            <span className="font-medium text-zinc-200">{created.name}</span> is
            queued for its first HTTP check.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <Link
            href={`/console/monitors/${created.id}`}
            onClick={onClose}
            className={FORM_PRIMARY_BUTTON_CLASSES}
          >
            Open monitor
          </Link>
          <button
            type="button"
            onClick={handleCreateAnother}
            className={FORM_SECONDARY_BUTTON_CLASSES}
          >
            Create another
          </button>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring rounded-lg px-3 py-2 text-center text-[12.5px] font-medium text-zinc-400 transition-colors hover:text-zinc-100"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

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
        <label htmlFor="monitor-name" className={FORM_LABEL_CLASSES}>
          Name
        </label>
        <input
          id="monitor-name"
          type="text"
          autoComplete="off"
          placeholder="Production API"
          {...register('name')}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'monitor-name-error' : undefined}
          className={formInputClasses(Boolean(errors.name))}
        />
        {errors.name ? (
          <p
            id="monitor-name-error"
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
        <label htmlFor="monitor-url" className={FORM_LABEL_CLASSES}>
          URL
        </label>
        <input
          id="monitor-url"
          type="url"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="https://api.example.com/health"
          {...register('url')}
          aria-invalid={errors.url ? true : undefined}
          aria-describedby={
            errors.url ? 'monitor-url-error' : 'monitor-url-helper'
          }
          className={formInputClasses(
            Boolean(errors.url),
            'font-mono text-[12.5px]',
          )}
        />
        {errors.url ? (
          <p id="monitor-url-error" role="alert" className={FORM_ERROR_CLASSES}>
            <CircleAlert
              aria-hidden="true"
              size={13}
              strokeWidth={2}
              className="mt-0.5 shrink-0"
            />
            {errors.url.message}
          </p>
        ) : (
          <p id="monitor-url-helper" className={FORM_HELPER_CLASSES}>
            Public http(s) URLs only. Private and local network targets are
            blocked.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="monitor-expected-status"
            className={FORM_LABEL_CLASSES}
          >
            Expected status
          </label>
          <input
            id="monitor-expected-status"
            type="number"
            inputMode="numeric"
            min={100}
            max={599}
            {...register('expected_status', { valueAsNumber: true })}
            aria-invalid={errors.expected_status ? true : undefined}
            aria-describedby={
              errors.expected_status
                ? 'monitor-expected-status-error'
                : undefined
            }
            className={formInputClasses(Boolean(errors.expected_status))}
          />
          {errors.expected_status ? (
            <p
              id="monitor-expected-status-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.expected_status.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="monitor-interval" className={FORM_LABEL_CLASSES}>
            Check interval
          </label>
          <select
            id="monitor-interval"
            {...register('interval_seconds', { valueAsNumber: true })}
            aria-invalid={errors.interval_seconds ? true : undefined}
            aria-describedby={
              errors.interval_seconds ? 'monitor-interval-error' : undefined
            }
            className={formInputClasses(Boolean(errors.interval_seconds))}
          >
            {INTERVAL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.interval_seconds ? (
            <p
              id="monitor-interval-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.interval_seconds.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="monitor-timeout" className={FORM_LABEL_CLASSES}>
            Timeout (seconds)
          </label>
          <input
            id="monitor-timeout"
            type="number"
            inputMode="numeric"
            min={1}
            max={30}
            {...register('timeout_seconds', { valueAsNumber: true })}
            aria-invalid={errors.timeout_seconds ? true : undefined}
            aria-describedby={
              errors.timeout_seconds ? 'monitor-timeout-error' : undefined
            }
            className={formInputClasses(Boolean(errors.timeout_seconds))}
          />
          {errors.timeout_seconds ? (
            <p
              id="monitor-timeout-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.timeout_seconds.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="monitor-threshold" className={FORM_LABEL_CLASSES}>
            Failure threshold
          </label>
          <input
            id="monitor-threshold"
            type="number"
            inputMode="numeric"
            min={1}
            max={10}
            {...register('failure_threshold', { valueAsNumber: true })}
            aria-invalid={errors.failure_threshold ? true : undefined}
            aria-describedby={
              errors.failure_threshold
                ? 'monitor-threshold-error'
                : 'monitor-threshold-helper'
            }
            className={formInputClasses(Boolean(errors.failure_threshold))}
          />
          {errors.failure_threshold ? (
            <p
              id="monitor-threshold-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              {errors.failure_threshold.message}
            </p>
          ) : (
            <p id="monitor-threshold-helper" className={FORM_HELPER_CLASSES}>
              Consecutive failures before opening an incident.
            </p>
          )}
        </div>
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
              Creating monitor…
            </>
          ) : (
            'Create monitor'
          )}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className={cx(FORM_SECONDARY_BUTTON_CLASSES)}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
