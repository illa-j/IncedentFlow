'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError } from '@/shared/lib/api-client';
import { FORM_ALERT_CLASSES } from '@/shared/lib/form-styles';
import { useCreateStatusPage, useUpdateStatusPage } from '../hooks';
import {
  statusPageFormSchema,
  type StatusPage,
  type StatusPageFormValues,
} from '../schemas';
import { StatusPageDescriptionField } from './status-page-form/StatusPageDescriptionField';
import { StatusPageFormActions } from './status-page-form/StatusPageFormActions';
import { StatusPageSlugField } from './status-page-form/StatusPageSlugField';
import { StatusPageTitleField } from './status-page-form/StatusPageTitleField';
import { StatusPageVisibilityField } from './status-page-form/StatusPageVisibilityField';

const SERVER_FIELD_MAP: Readonly<Record<string, keyof StatusPageFormValues>> = {
  title: 'title',
  slug: 'slug',
  description: 'description',
  is_public: 'is_public',
};

interface StatusPageFormProps {
  readonly page?: StatusPage;
  readonly onCancel: () => void;
  readonly onSaved: (page: StatusPage) => void;
}

export function StatusPageForm({
  page,
  onCancel,
  onSaved,
}: StatusPageFormProps) {
  const createMutation = useCreateStatusPage();
  const updateMutation = useUpdateStatusPage(page?.id ?? '');
  const mutation = page ? updateMutation : createMutation;
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StatusPageFormValues>({
    resolver: zodResolver(statusPageFormSchema),
    defaultValues: {
      title: page?.title ?? '',
      slug: page?.slug ?? '',
      description: page?.description ?? '',
      is_public: page?.is_public ?? false,
    },
  });

  const onSubmit = async (values: StatusPageFormValues) => {
    setServerError(null);
    mutation.reset();
    try {
      const saved = page
        ? await updateMutation.mutateAsync(values)
        : await createMutation.mutateAsync(values);
      onSaved(saved);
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
            page
              ? 'Could not update status page. Please fix the highlighted field and try again.'
              : 'Could not create status page. Please fix the highlighted field and try again.',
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

      <StatusPageTitleField register={register} error={errors.title} />
      <StatusPageSlugField register={register} error={errors.slug} />
      <StatusPageDescriptionField
        register={register}
        error={errors.description}
      />
      <StatusPageVisibilityField register={register} />
      <StatusPageFormActions
        pending={pending}
        isEditing={Boolean(page)}
        onCancel={onCancel}
      />
    </form>
  );
}
