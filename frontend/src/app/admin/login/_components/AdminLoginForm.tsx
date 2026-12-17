'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, Loader2 } from 'lucide-react';
import { useAdminLogin } from '@/shared/features/admin/hooks';
import {
  adminLoginSchema,
  type AdminLoginValues,
} from '@/shared/features/admin/schemas';
import {
  FORM_ALERT_CLASSES,
  FORM_ERROR_CLASSES,
  FORM_LABEL_CLASSES,
  FORM_PRIMARY_BUTTON_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';

export function AdminLoginForm() {
  const router = useRouter();
  const mutation = useAdminLogin();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = async (values: AdminLoginValues) => {
    setServerError(null);
    try {
      await mutation.mutateAsync(values);
      router.push('/admin');
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.',
      );
    }
  };

  const pending = mutation.isPending || isSubmitting;

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-6 shadow-[0_40px_90px_-50px_rgba(0,0,0,0.95)] sm:p-8">
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-indigo-300">
        IncidentFlow admin
      </p>
      <h1 className="mt-3 text-[26px] font-semibold tracking-[-0.03em] text-zinc-50">
        Admin sign in
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-zinc-400">
        Use your administrator credentials to open the admin panel.
      </p>

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        aria-busy={pending ? true : undefined}
        className="mt-6 space-y-4"
      >
        {serverError ? (
          <div role="alert" className={FORM_ALERT_CLASSES}>
            {serverError}
          </div>
        ) : null}

        <div>
          <label htmlFor="admin-username" className={FORM_LABEL_CLASSES}>
            Username
          </label>
          <input
            id="admin-username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            {...register('username')}
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={
              errors.username ? 'admin-username-error' : undefined
            }
            className={formInputClasses(Boolean(errors.username))}
          />
          {errors.username ? (
            <p
              id="admin-username-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              <CircleAlert
                aria-hidden="true"
                size={13}
                strokeWidth={2}
                className="mt-0.5 shrink-0"
              />
              {errors.username.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="admin-password" className={FORM_LABEL_CLASSES}>
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={
              errors.password ? 'admin-password-error' : undefined
            }
            className={formInputClasses(Boolean(errors.password))}
          />
          {errors.password ? (
            <p
              id="admin-password-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              <CircleAlert
                aria-hidden="true"
                size={13}
                strokeWidth={2}
                className="mt-0.5 shrink-0"
              />
              {errors.password.message}
            </p>
          ) : null}
        </div>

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
              Signing in…
            </>
          ) : (
            'Sign in to admin'
          )}
        </button>
      </form>
    </div>
  );
}
