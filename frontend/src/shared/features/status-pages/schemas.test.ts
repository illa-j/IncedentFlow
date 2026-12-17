import { describe, expect, it } from 'vitest';
import { statusPageFormSchema } from './schemas';

describe('statusPageFormSchema', () => {
  it('normalizes a valid form payload', () => {
    const parsed = statusPageFormSchema.parse({
      title: '  Acme Status  ',
      slug: '  Acme-Status  ',
      description: '  All systems operational  ',
      is_public: true,
    });

    expect(parsed).toEqual({
      title: 'Acme Status',
      slug: 'acme-status',
      description: 'All systems operational',
      is_public: true,
    });
  });

  it('rejects invalid slug and empty title', () => {
    expect(
      statusPageFormSchema.safeParse({
        title: 'Status',
        slug: 'Bad Slug',
        description: '',
        is_public: false,
      }).success,
    ).toBe(false);
    expect(
      statusPageFormSchema.safeParse({
        title: '   ',
        slug: 'valid-slug',
        description: '',
        is_public: false,
      }).success,
    ).toBe(false);
  });
});
