import { describe, expect, it } from 'vitest';
import { createMonitorSchema, monitorSchema } from './schemas';

const validMonitor = {
  id: 'monitor-1',
  name: 'Production API',
  url: 'https://api.example.com/health',
  method: 'GET',
  expected_status: 200,
  interval_seconds: 60,
  timeout_seconds: 10,
  is_active: true,
  status: 'operational',
  consecutive_failures: 0,
  failure_threshold: 2,
  last_status_code: 200,
  last_latency_ms: 84,
  last_error: null,
  last_checked_at: '2026-12-17T10:00:00Z',
  next_check_at: '2026-12-17T10:01:00Z',
  created_at: '2026-12-17T09:00:00Z',
  updated_at: '2026-12-17T10:00:00Z',
  uptime_24h: 99.98,
  uptime_90d: 99.95,
  avg_latency_ms: 84,
};

describe('monitor schemas', () => {
  it('parses monitor API responses with nullable metrics', () => {
    const parsed = monitorSchema.parse({
      ...validMonitor,
      last_status_code: null,
      last_checked_at: null,
      uptime_24h: null,
      avg_latency_ms: null,
    });

    expect(parsed.id).toBe('monitor-1');
    expect(parsed.status).toBe('operational');
    expect(parsed.last_checked_at).toBeNull();
  });

  it('validates monitor creation values', () => {
    const parsed = createMonitorSchema.parse({
      name: ' Production API ',
      url: ' https://api.example.com/health ',
      expected_status: 204,
      interval_seconds: 60,
      timeout_seconds: 10,
      failure_threshold: 2,
    });

    expect(parsed.name).toBe('Production API');
    expect(parsed.url).toBe('https://api.example.com/health');
    expect(parsed.expected_status).toBe(204);
  });

  it('rejects invalid URLs and too-small intervals', () => {
    const result = createMonitorSchema.safeParse({
      name: 'Local',
      url: 'ftp://example.com',
      expected_status: 200,
      interval_seconds: 10,
      timeout_seconds: 10,
      failure_threshold: 2,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain('URL must start with http:// or https://.');
      expect(messages).toContain('Interval must be at least 30 seconds.');
    }
  });
});
