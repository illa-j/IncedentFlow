import { describe, expect, it } from 'vitest';
import { areStatusPageMonitorsPropsEqual } from './StatusPageMonitorsSection';

describe('StatusPageMonitorsSection memo comparator', () => {
  it('ignores a fresh monitor_ids array with the same contents', () => {
    expect(
      areStatusPageMonitorsPropsEqual(
        { pageId: 'page-1', monitorIds: ['m-1', 'm-2'] },
        { pageId: 'page-1', monitorIds: ['m-1', 'm-2'] },
      ),
    ).toBe(true);
  });

  it('rerenders when page, membership or order changes', () => {
    const base = { pageId: 'page-1', monitorIds: ['m-1', 'm-2'] };
    expect(
      areStatusPageMonitorsPropsEqual(base, {
        pageId: 'page-2',
        monitorIds: ['m-1', 'm-2'],
      }),
    ).toBe(false);
    expect(
      areStatusPageMonitorsPropsEqual(base, {
        pageId: 'page-1',
        monitorIds: ['m-1', 'm-3'],
      }),
    ).toBe(false);
    expect(
      areStatusPageMonitorsPropsEqual(base, {
        pageId: 'page-1',
        monitorIds: ['m-2', 'm-1'],
      }),
    ).toBe(false);
  });
});
