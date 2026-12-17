import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SectionHeading } from './SectionHeading';

describe('SectionHeading', () => {
  it('associates the section heading with its id and renders the description', () => {
    render(
      <SectionHeading
        id="example-heading"
        index="01"
        eyebrow="Monitoring"
        title="See what your users see."
        description="Checks from around the world."
      />,
    );

    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'See what your users see.',
    });

    expect(heading).toHaveAttribute('id', 'example-heading');
    expect(
      screen.getByText('Checks from around the world.'),
    ).toBeInTheDocument();
  });
});
