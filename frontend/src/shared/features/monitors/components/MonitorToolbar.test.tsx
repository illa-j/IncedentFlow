import { Profiler } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MonitorToolbar } from './MonitorToolbar';
import { MONITOR_SEARCH_DEBOUNCE_MS } from '../hooks';
import { useWorkspaceStore } from '../store/workspace-store';

beforeEach(() => {
  useWorkspaceStore.setState({
    monitorStatus: 'all',
    monitorQuery: '',
    monitorFiltersResetCount: 0,
    createMonitorOpen: false,
    recentlyViewed: [],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('MonitorToolbar', () => {
  it('debounces search input before committing it to the shared store', () => {
    vi.useFakeTimers();
    render(<MonitorToolbar />);

    const input = screen.getByRole('searchbox', { name: 'Search monitors' });
    fireEvent.change(input, { target: { value: 'A' } });
    fireEvent.change(input, { target: { value: 'AP' } });
    fireEvent.change(input, { target: { value: 'API' } });

    expect(input).toHaveValue('API');
    expect(useWorkspaceStore.getState().monitorQuery).toBe('');

    act(() => {
      vi.advanceTimersByTime(MONITOR_SEARCH_DEBOUNCE_MS - 1);
    });
    expect(useWorkspaceStore.getState().monitorQuery).toBe('');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(useWorkspaceStore.getState().monitorQuery).toBe('API');
  });

  it('does not render the toolbar on each keystroke before the debounce', () => {
    vi.useFakeTimers();
    const onRender = vi.fn();
    render(
      <Profiler id="monitor-toolbar" onRender={onRender}>
        <MonitorToolbar />
      </Profiler>,
    );
    onRender.mockClear();

    const input = screen.getByRole('searchbox', { name: 'Search monitors' });
    fireEvent.change(input, { target: { value: 'A' } });
    fireEvent.change(input, { target: { value: 'AP' } });
    fireEvent.change(input, { target: { value: 'API' } });

    expect(input).toHaveValue('API');
    expect(onRender).not.toHaveBeenCalled();
  });

  it('clears the immediate input value when filters are reset', () => {
    vi.useFakeTimers();
    useWorkspaceStore.setState({ monitorStatus: 'down', monitorQuery: 'api' });
    render(<MonitorToolbar />);

    const input = screen.getByRole('searchbox', { name: 'Search monitors' });
    expect(input).toHaveValue('api');

    fireEvent.change(input, { target: { value: 'api 2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(input).toHaveValue('');
    expect(useWorkspaceStore.getState().monitorStatus).toBe('all');
    expect(useWorkspaceStore.getState().monitorQuery).toBe('');

    act(() => {
      vi.advanceTimersByTime(MONITOR_SEARCH_DEBOUNCE_MS * 2);
    });
    expect(useWorkspaceStore.getState().monitorQuery).toBe('');
  });
});
