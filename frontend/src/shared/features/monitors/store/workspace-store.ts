'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MonitorStatus } from '../schemas';

export interface RecentMonitor {
  readonly id: string;
  readonly name: string;
}

export interface WorkspaceState {
  readonly monitorStatus: MonitorStatus | 'all';
  readonly monitorQuery: string;
  readonly monitorFiltersResetCount: number;
  readonly createMonitorOpen: boolean;
  readonly recentlyViewed: RecentMonitor[];
  readonly setMonitorStatus: (status: MonitorStatus | 'all') => void;
  readonly setMonitorQuery: (query: string) => void;
  readonly resetMonitorFilters: () => void;
  readonly openCreateMonitor: () => void;
  readonly closeCreateMonitor: () => void;
  readonly setCreateMonitorOpen: (open: boolean) => void;
  readonly rememberMonitor: (monitor: RecentMonitor) => void;
  readonly forgetMonitor: (id: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      monitorStatus: 'all',
      monitorQuery: '',
      monitorFiltersResetCount: 0,
      createMonitorOpen: false,
      recentlyViewed: [],
      setMonitorStatus: (status) => set({ monitorStatus: status }),
      setMonitorQuery: (query) => set({ monitorQuery: query }),
      resetMonitorFilters: () =>
        set((state) => ({
          monitorStatus: 'all',
          monitorQuery: '',
          monitorFiltersResetCount: state.monitorFiltersResetCount + 1,
        })),
      openCreateMonitor: () => set({ createMonitorOpen: true }),
      closeCreateMonitor: () => set({ createMonitorOpen: false }),
      setCreateMonitorOpen: (open) => set({ createMonitorOpen: open }),
      rememberMonitor: (monitor) =>
        set((state) => ({
          recentlyViewed: [
            monitor,
            ...state.recentlyViewed.filter((item) => item.id !== monitor.id),
          ].slice(0, 5),
        })),
      forgetMonitor: (id) =>
        set((state) => ({
          recentlyViewed: state.recentlyViewed.filter((item) => item.id !== id),
        })),
    }),
    {
      name: 'incidentflow-workspace',
      skipHydration: true,
      partialize: (state) => ({
        monitorStatus: state.monitorStatus,
        monitorQuery: state.monitorQuery,
        recentlyViewed: state.recentlyViewed,
      }),
    },
  ),
);
