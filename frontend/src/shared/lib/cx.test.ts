import { describe, expect, it } from 'vitest';
import { cx } from './cx';

describe('cx', () => {
  it('joins truthy class names and drops empty values', () => {
    expect(cx('btn', false, undefined, null, 'btn-primary')).toBe(
      'btn btn-primary',
    );
  });

  it('returns an empty string when nothing is passed', () => {
    expect(cx()).toBe('');
  });
});
