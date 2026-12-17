import { Profiler } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithQuery } from '@/shared/test/test-utils';
import { AdminAuditFilters } from './audit/AdminAuditFilters';
import { AdminSimpleSearch } from './catalog/AdminSimpleSearch';
import { AdminPaymentsFilters } from './payments/AdminPaymentsFilters';
import { AdminUsersFilters } from './users/AdminUsersFilters';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Admin filter forms', () => {
  it('keeps users filters uncontrolled and applies values on submit', async () => {
    const ui = userEvent.setup();
    const onApply = vi.fn();
    const onRender = vi.fn();
    renderWithQuery(
      <Profiler id="users-filters" onRender={onRender}>
        <AdminUsersFilters onApply={onApply} />
      </Profiler>,
    );
    onRender.mockClear();

    await ui.type(screen.getByLabelText('Search users'), '  alice  ');
    await ui.selectOptions(screen.getByLabelText('Status'), 'blocked');
    await ui.selectOptions(screen.getByLabelText('Sort by'), 'first_name');
    await ui.selectOptions(screen.getByLabelText('Order'), 'asc');
    expect(onRender).not.toHaveBeenCalled();

    await ui.click(screen.getByRole('button', { name: 'Search' }));
    expect(onApply).toHaveBeenCalledWith({
      search: 'alice',
      blocked: 'blocked',
      sort: 'first_name',
      order: 'asc',
    });

    await ui.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onApply).toHaveBeenLastCalledWith({
      search: '',
      blocked: 'all',
      sort: 'created_at',
      order: 'desc',
    });
    expect(screen.getByLabelText('Search users')).toHaveValue('');
    expect(screen.getByLabelText('Status')).toHaveValue('all');
  });

  it('keeps payments filters uncontrolled and applies values on submit', async () => {
    const ui = userEvent.setup();
    const onApply = vi.fn();
    const onRender = vi.fn();
    renderWithQuery(
      <Profiler id="payments-filters" onRender={onRender}>
        <AdminPaymentsFilters onApply={onApply} />
      </Profiler>,
    );
    onRender.mockClear();

    await ui.type(screen.getByLabelText('Search payments'), 'charge-1');
    await ui.selectOptions(screen.getByLabelText('Status'), 'paid');
    await ui.selectOptions(screen.getByLabelText('Plan'), 'pro');
    expect(onRender).not.toHaveBeenCalled();

    await ui.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalledWith({
      search: 'charge-1',
      status: 'paid',
      plan: 'pro',
    });

    await ui.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onApply).toHaveBeenLastCalledWith({
      search: '',
      status: '',
      plan: '',
    });
    expect(screen.getByLabelText('Search payments')).toHaveValue('');
  });

  it('keeps audit filters uncontrolled and applies trimmed values', async () => {
    const ui = userEvent.setup();
    const onApply = vi.fn();
    const onRender = vi.fn();
    renderWithQuery(
      <Profiler id="audit-filters" onRender={onRender}>
        <AdminAuditFilters onApply={onApply} />
      </Profiler>,
    );
    onRender.mockClear();

    await ui.type(screen.getByLabelText('Admin'), ' admin ');
    await ui.type(screen.getByLabelText('Action'), ' admin.login ');
    await ui.type(screen.getByLabelText('Target type'), ' user ');
    expect(onRender).not.toHaveBeenCalled();

    await ui.click(screen.getByRole('button', { name: 'Filter' }));
    expect(onApply).toHaveBeenCalledWith({
      admin_username: 'admin',
      action: 'admin.login',
      target_type: 'user',
    });
  });

  it('keeps simple search uncontrolled and resets the input', async () => {
    const ui = userEvent.setup();
    const onSearch = vi.fn();
    const onRender = vi.fn();
    renderWithQuery(
      <Profiler id="simple-search" onRender={onRender}>
        <AdminSimpleSearch
          id="admin-monitor-search"
          label="Search monitors"
          placeholder="Monitor name"
          onSearch={onSearch}
        />
      </Profiler>,
    );
    onRender.mockClear();

    const input = screen.getByRole('searchbox', { name: 'Search monitors' });
    await ui.type(input, ' api ');
    expect(onRender).not.toHaveBeenCalled();
    await ui.click(screen.getByRole('button', { name: 'Search' }));
    expect(onSearch).toHaveBeenCalledWith('api');

    await ui.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onSearch).toHaveBeenLastCalledWith('');
    expect(input).toHaveValue('');
  });
});
