import { beforeEach, describe, expect, it } from 'vitest';
import { useWorkspaceStore } from './workspace-store';

beforeEach(() => {
  useWorkspaceStore.setState({
    monitorStatus: 'all',
    monitorQuery: '',
    createMonitorOpen: false,
    recentlyViewed: [],
  });
});

describe('workspace store', () => {
  it('updates and resets monitor filters', () => {
    const state = useWorkspaceStore.getState();
    state.setMonitorStatus('down');
    state.setMonitorQuery('api');

    expect(useWorkspaceStore.getState()).toMatchObject({
      monitorStatus: 'down',
      monitorQuery: 'api',
    });

    useWorkspaceStore.getState().resetMonitorFilters();
    expect(useWorkspaceStore.getState()).toMatchObject({
      monitorStatus: 'all',
      monitorQuery: '',
    });
  });

  it('controls the shared create monitor sheet flag', () => {
    useWorkspaceStore.getState().openCreateMonitor();
    expect(useWorkspaceStore.getState().createMonitorOpen).toBe(true);

    useWorkspaceStore.getState().closeCreateMonitor();
    expect(useWorkspaceStore.getState().createMonitorOpen).toBe(false);

    useWorkspaceStore.getState().setCreateMonitorOpen(true);
    expect(useWorkspaceStore.getState().createMonitorOpen).toBe(true);
  });

  it('keeps unique recently viewed monitors, newest first and capped at five', () => {
    const store = useWorkspaceStore.getState();
    for (let index = 1; index <= 6; index += 1) {
      store.rememberMonitor({
        id: `m-${index}`,
        name: `Monitor ${index}`,
      });
    }
    store.rememberMonitor({ id: 'm-4', name: 'Monitor 4 updated' });

    const recent = useWorkspaceStore.getState().recentlyViewed;
    expect(recent).toHaveLength(5);
    expect(recent[0]).toEqual({ id: 'm-4', name: 'Monitor 4 updated' });
    expect(recent.map((item) => item.id)).toEqual([
      'm-4',
      'm-6',
      'm-5',
      'm-3',
      'm-2',
    ]);
  });

  it('forgets a deleted monitor from recently viewed', () => {
    const store = useWorkspaceStore.getState();
    store.rememberMonitor({ id: 'm-1', name: 'API' });
    store.rememberMonitor({ id: 'm-2', name: 'Web' });
    store.forgetMonitor('m-1');

    expect(useWorkspaceStore.getState().recentlyViewed).toEqual([
      { id: 'm-2', name: 'Web' },
    ]);
  });

  it('persists filters and recent monitors but not transient sheet state', () => {
    const options = useWorkspaceStore.persist.getOptions();
    expect(options.name).toBe('incidentflow-workspace');

    const state = useWorkspaceStore.getState();
    const partialize = options.partialize;
    expect(partialize).toBeDefined();
    if (partialize) {
      expect(
        partialize({
          ...state,
          monitorStatus: 'degraded',
          monitorQuery: 'api',
          createMonitorOpen: true,
          recentlyViewed: [{ id: 'm-1', name: 'API' }],
        }),
      ).toEqual({
        monitorStatus: 'degraded',
        monitorQuery: 'api',
        recentlyViewed: [{ id: 'm-1', name: 'API' }],
      });
    }
  });
});
