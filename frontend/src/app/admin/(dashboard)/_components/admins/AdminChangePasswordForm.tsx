'use client';

import { memo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, Loader2 } from 'lucide-react';
import { useChangeAdminPassword } from '@/shared/features/admin/hooks';
import {
  adminChangePasswordSchema,
  type AdminChangePasswordValues,
} from '@/shared/features/admin/schemas';
import {
  FORM_ALERT_CLASSES,
  FORM_ERROR_CLASSES,
  FORM_LABEL_CLASSES,
  FORM_PRIMARY_BUTTON_CLASSES,
  formInputClasses,
} from '@/shared/lib/form-styles';

export const AdminChangePasswordForm = memo(function AdminChangePasswordForm() {
  const mutation = useChangeAdminPassword();
  const [notice, setNotice] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminChangePasswordValues>({
    resolver: zodResolver(adminChangePasswordSchema),
    defaultValues: { username: '', old_password: '', new_password: '' },
  });
  const pending = mutation.isPending || isSubmitting;

  const onSubmit = async (values: AdminChangePasswordValues) => {
    setNotice(null);
    setServerError(null);
    try {
      await mutation.mutateAsync({
        username: values.username.trim() || undefined,
        old_password: values.old_password,
        new_password: values.new_password,
      });
      setNotice('Password changed successfully.');
      reset({
        username: values.username,
        old_password: '',
        new_password: '',
      });
    } catch (caught) {
      setServerError(
        caught instanceof Error ? caught.message : 'Unable to change password.',
      );
    }
  };

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      aria-busy={pending ? true : undefined}
      className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-5"
    >
      <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-zinc-100">
        Change password
      </h2>
      <p className="mt-1 text-[12.5px] leading-5 text-zinc-400">
        Leave the username blank to change your own password. Changing another
        admin&apos;s password requires owner access.
      </p>
      {notice ? (
        <p role="status" className="mt-4 text-[12px] text-emerald-300">
          {notice}
        </p>
      ) : null}
      {serverError ? (
        <div role="alert" className={`${FORM_ALERT_CLASSES} mt-4`}>
          {serverError}
        </div>
      ) : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="admin-change-username" className={FORM_LABEL_CLASSES}>
            Target username
          </label>
          <input
            id="admin-change-username"
            type="text"
            autoComplete="off"
            {...register('username')}
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={
              errors.username ? 'admin-change-username-error' : undefined
            }
            className={formInputClasses(Boolean(errors.username))}
          />
          {errors.username ? (
            <p
              id="admin-change-username-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              <CircleAlert aria-hidden="true" size={13} strokeWidth={2} />
              {errors.username.message}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="admin-change-old" className={FORM_LABEL_CLASSES}>
            Current password
          </label>
          <input
            id="admin-change-old"
            type="password"
            autoComplete="current-password"
            {...register('old_password')}
            aria-invalid={errors.old_password ? true : undefined}
            aria-describedby={
              errors.old_password ? 'admin-change-old-error' : undefined
            }
            className={formInputClasses(Boolean(errors.old_password))}
          />
          {errors.old_password ? (
            <p
              id="admin-change-old-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              <CircleAlert aria-hidden="true" size={13} strokeWidth={2} />
              {errors.old_password.message}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="admin-change-new" className={FORM_LABEL_CLASSES}>
            New password
          </label>
          <input
            id="admin-change-new"
            type="password"
            autoComplete="new-password"
            {...register('new_password')}
            aria-invalid={errors.new_password ? true : undefined}
            aria-describedby={
              errors.new_password ? 'admin-change-new-error' : undefined
            }
            className={formInputClasses(Boolean(errors.new_password))}
          />
          {errors.new_password ? (
            <p
              id="admin-change-new-error"
              role="alert"
              className={FORM_ERROR_CLASSES}
            >
              <CircleAlert aria-hidden="true" size={13} strokeWidth={2} />
              {errors.new_password.message}
            </p>
          ) : null}
        </div>
      </div>
      <button
        type="submit"
        disabled={pending}
        className={`${FORM_PRIMARY_BUTTON_CLASSES} mt-4 sm:w-auto sm:px-6`}
      >
        {pending ? (
          <>
            <Loader2
              aria-hidden="true"
              size={15}
              strokeWidth={2}
              className="animate-spin"
            />
            Saving…
          </>
        ) : (
          'Change password'
        )}
      </button>
    </form>
  );
});
