'use client';

import { useMemo } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  createMonitor,
  deleteMonitor,
  fetchMonitor,
  fetchMonitorChecks,
  fetchMonitorStats,
  fetchMonitors,
  triggerMonitorCheck,
  updateMonitor,
  type MonitorFilters,
} from './api';
import { useWorkspaceStore } from './store/workspace-store';
import type {
  CreateMonitorValues,
  MonitorDetail,
  MonitorRange,
  MonitorUpdateInput,
} from './schemas';

export const MONITOR_SEARCH_DEBOUNCE_MS = 250;

export const monitorKeys = {
  all: ['monitors'] as const,
  lists: () => [...monitorKeys.all, 'list'] as const,
  list: (filters: MonitorFilters) => [...monitorKeys.lists(), filters] as const,
  details: () => [...monitorKeys.all, 'detail'] as const,
  detail: (monitorId: string) => [...monitorKeys.details(), monitorId] as const,
  checks: (monitorId: string, range: MonitorRange) =>
    [...monitorKeys.detail(monitorId), 'checks', range] as const,
  stats: (monitorId: string, range: MonitorRange) =>
    [...monitorKeys.detail(monitorId), 'stats', range] as const,
};

export function useMonitorFilters() {
  const status = useWorkspaceStore((state) => state.monitorStatus);
  const query = useWorkspaceStore((state) => state.monitorQuery);
  const setStatus = useWorkspaceStore((state) => state.setMonitorStatus);
  const setQuery = useWorkspaceStore((state) => state.setMonitorQuery);
  const reset = useWorkspaceStore((state) => state.resetMonitorFilters);

  const filters = useMemo<MonitorFilters>(() => {
    const search = query.trim();
    return {
      ...(status !== 'all' ? { status } : {}),
      ...(search ? { search } : {}),
    };
  }, [status, query]);

  return {
    status,
    query,
    filters,
    isFiltered: status !== 'all' || query.trim().length > 0,
    setStatus,
    setQuery,
    reset,
  };
}

export function useMonitors(filters: MonitorFilters = {}) {
  return useQuery({
    queryKey: monitorKeys.list(filters),
    queryFn: ({ signal }) => fetchMonitors(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useMonitor(monitorId: string) {
  return useQuery({
    queryKey: monitorKeys.detail(monitorId),
    queryFn: ({ signal }) => fetchMonitor(monitorId, signal),
    enabled: Boolean(monitorId),
  });
}

export function useMonitorChecks(monitorId: string, range: MonitorRange) {
  return useQuery({
    queryKey: monitorKeys.checks(monitorId, range),
    queryFn: ({ signal }) => fetchMonitorChecks(monitorId, range, signal),
    enabled: Boolean(monitorId),
  });
}

export function useMonitorStats(monitorId: string, range: MonitorRange) {
  return useQuery({
    queryKey: monitorKeys.stats(monitorId, range),
    queryFn: ({ signal }) => fetchMonitorStats(monitorId, range, signal),
    enabled: Boolean(monitorId),
  });
}

export function useCreateMonitor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateMonitorValues) => createMonitor(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: monitorKeys.lists() });
    },
  });
}

export function useUpdateMonitor(monitorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MonitorUpdateInput) => updateMonitor(monitorId, input),
    onSuccess: (updated) => {
      queryClient.setQueryData<MonitorDetail | undefined>(
        monitorKeys.detail(monitorId),
        (current) =>
          current
            ? { ...current, ...updated, recent_checks: current.recent_checks }
            : current,
      );
      // Checks, stats and incidents did not change from editing monitor
      // settings; only list views need a refetch. Invalidating monitorKeys.all
      // here would refetch all detail/checks/stats queries and rerender them.
      void queryClient.invalidateQueries({ queryKey: monitorKeys.lists() });
    },
  });
}

export function useDeleteMonitor() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (monitorId: string) => deleteMonitor(monitorId),
    onSuccess: (_result, monitorId) => {
      queryClient.removeQueries({
        queryKey: monitorKeys.detail(monitorId),
      });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.lists() });
    },
  });
}

export function useTriggerMonitorCheck(monitorId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => triggerMonitorCheck(monitorId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: monitorKeys.detail(monitorId),
      });
    },
  });
}
