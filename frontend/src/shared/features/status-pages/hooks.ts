'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  attachStatusPageMonitor,
  createStatusPage,
  deleteStatusPage,
  detachStatusPageMonitor,
  fetchPublicStatusPage,
  fetchStatusPage,
  fetchStatusPages,
  updateStatusPage,
} from './api';
import type { PublicStatusPage, StatusPageFormValues } from './schemas';

export const statusPageKeys = {
  all: ['status-pages'] as const,
  lists: () => [...statusPageKeys.all, 'list'] as const,
  list: () => [...statusPageKeys.lists()] as const,
  details: () => [...statusPageKeys.all, 'detail'] as const,
  detail: (pageId: string) => [...statusPageKeys.details(), pageId] as const,
  public: (slug: string) => ['public-status', slug] as const,
};

export function useStatusPages() {
  return useQuery({
    queryKey: statusPageKeys.list(),
    queryFn: ({ signal }) => fetchStatusPages(signal),
  });
}

export function useStatusPage(pageId: string) {
  return useQuery({
    queryKey: statusPageKeys.detail(pageId),
    queryFn: ({ signal }) => fetchStatusPage(pageId, signal),
    enabled: Boolean(pageId),
  });
}

export function useCreateStatusPage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: StatusPageFormValues) => createStatusPage(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.lists(),
      });
    },
  });
}

export function useUpdateStatusPage(pageId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: StatusPageFormValues) =>
      updateStatusPage(pageId, values),
    onSuccess: (updated) => {
      queryClient.setQueryData(statusPageKeys.detail(pageId), updated);
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.lists(),
      });
    },
  });
}

export function useDeleteStatusPage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (pageId: string) => deleteStatusPage(pageId),
    onSuccess: (_result, pageId) => {
      queryClient.removeQueries({
        queryKey: statusPageKeys.detail(pageId),
      });
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.lists(),
      });
    },
  });
}

export function useAttachStatusPageMonitor(pageId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (monitorId: string) =>
      attachStatusPageMonitor(pageId, monitorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.detail(pageId),
      });
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.lists(),
      });
    },
  });
}

export function useDetachStatusPageMonitor(pageId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (monitorId: string) =>
      detachStatusPageMonitor(pageId, monitorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.detail(pageId),
      });
      void queryClient.invalidateQueries({
        queryKey: statusPageKeys.lists(),
      });
    },
  });
}

export function usePublicStatusPage(
  slug: string,
  initialPage?: PublicStatusPage,
) {
  return useQuery({
    queryKey: statusPageKeys.public(slug),
    queryFn: ({ signal }) => fetchPublicStatusPage(slug, signal),
    enabled: Boolean(slug),
    refetchInterval: 30_000,
    initialData: initialPage,
  });
}
