'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  addIncidentUpdate,
  fetchIncident,
  fetchIncidents,
  type IncidentFilters,
  type IncidentUpdateInput,
} from './api';

export const incidentKeys = {
  all: ['incidents'] as const,
  lists: () => [...incidentKeys.all, 'list'] as const,
  list: (filters: IncidentFilters) =>
    [...incidentKeys.lists(), filters] as const,
  details: () => [...incidentKeys.all, 'detail'] as const,
  detail: (incidentId: string) =>
    [...incidentKeys.details(), incidentId] as const,
};

export function useIncidents(filters: IncidentFilters = {}) {
  return useQuery({
    queryKey: incidentKeys.list(filters),
    queryFn: ({ signal }) => fetchIncidents(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useIncident(incidentId: string) {
  return useQuery({
    queryKey: incidentKeys.detail(incidentId),
    queryFn: ({ signal }) => fetchIncident(incidentId, signal),
    enabled: Boolean(incidentId),
  });
}

export function useAddIncidentUpdate(incidentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: IncidentUpdateInput) =>
      addIncidentUpdate(incidentId, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(incidentKeys.detail(incidentId), updated);
      // The POST response already contains the full IncidentDetail, so only
      // list views need to be refreshed. Invalidating the detail key here
      // would trigger an unnecessary GET /incidents/:id right after posting.
      void queryClient.invalidateQueries({ queryKey: incidentKeys.lists() });
    },
  });
}
