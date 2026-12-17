import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('renders the IncidentFlow wordmark and a decorative brand mark', () => {
    const { container } = render(
      <Logo className="flex items-center gap-2.5" />,
    );

    expect(screen.getByText('IncidentFlow')).toBeInTheDocument();

    const mark = container.querySelector('img');
    expect(mark).not.toBeNull();
    expect(mark?.getAttribute('src')).toContain('incidentflow-mark.png');
    expect(mark).toHaveAttribute('alt', '');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('width', '32');
    expect(mark).toHaveAttribute('height', '32');
  });

  it('marks the header mark as a high-priority LCP candidate', () => {
    const { container } = render(
      <Logo className="flex items-center gap-2.5" priority />,
    );

    const mark = container.querySelector('img');
    expect(mark).toHaveAttribute('fetchpriority', 'high');
  });
});
