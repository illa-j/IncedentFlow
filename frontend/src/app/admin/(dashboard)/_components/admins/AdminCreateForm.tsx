'use client';

import { memo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, Loader2 } from 'lucide-react';
import { useCreateAdmin } from '@/shared/features/admin/hooks';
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

export const AdminCreateForm = memo(function AdminCreateForm() {
  const mutation = useCreateAdmin();
  const [notice, setNotice] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { username: '', password: '' },
  });
  const pending = mutation.isPending || isSubmitting;

  const onSubmit = async (values: AdminLoginValues) => {
    setNotice(null);
    setServerError(null);
    try {
      const created = await mutation.mutateAsync(values);
      setNotice(`Administrator ${created.username} created.`);
      reset({ username: '', password: '' });
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : 'Unable to create admin.',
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
        Create administrator
      </h2>
      <p className="mt-1 text-[12.5px] leading-5 text-zinc-400">
        New administrators have read access to the panel but cannot run
        owner-only actions.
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
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-create-username" className={FORM_LABEL_CLASSES}>
            Username
          </label>
          <input
            id="admin-create-username"
            type="text"
            autoComplete="off"
            {...register('username')}
            aria-invalid={errors.username ? true : undefined}
            className={formInputClasses(Boolean(errors.username))}
          />
          {errors.username ? (
            <p role="alert" className={FORM_ERROR_CLASSES}>
              <CircleAlert aria-hidden="true" size={13} strokeWidth={2} />
              {errors.username.message}
            </p>
          ) : null}
        </div>
        <div>
          <label htmlFor="admin-create-password" className={FORM_LABEL_CLASSES}>
            Password
          </label>
          <input
            id="admin-create-password"
            type="password"
            autoComplete="new-password"
            {...register('password')}
            aria-invalid={errors.password ? true : undefined}
            className={formInputClasses(Boolean(errors.password))}
          />
          {errors.password ? (
            <p role="alert" className={FORM_ERROR_CLASSES}>
              <CircleAlert aria-hidden="true" size={13} strokeWidth={2} />
              {errors.password.message}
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
            Creating…
          </>
        ) : (
          'Create admin'
        )}
      </button>
    </form>
  );
});
