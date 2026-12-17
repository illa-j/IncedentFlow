import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sheet } from './Sheet';

function SheetHarness({
  onOpenChange,
}: {
  readonly onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open sheet
      </button>
      <Sheet
        open={open}
        onOpenChange={(nextOpen) => {
          onOpenChange?.(nextOpen);
          setOpen(nextOpen);
        }}
      >
        <Sheet.Content>
          <Sheet.Header>
            <div>
              <Sheet.Title>Test sheet</Sheet.Title>
              <Sheet.Description>Sheet description</Sheet.Description>
            </div>
            <Sheet.Close />
          </Sheet.Header>
          <Sheet.Body>
            <label htmlFor="sheet-input">Name</label>
            <input id="sheet-input" />
          </Sheet.Body>
          <Sheet.Footer>
            <button type="button">Save</button>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet>
    </div>
  );
}

describe('Sheet compound component', () => {
  it('does not render a dialog until opened', () => {
    render(<SheetHarness />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('wires ARIA ids, focuses the dialog and closes on Escape returning focus', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<SheetHarness onOpenChange={onOpenChange} />);

    const trigger = screen.getByRole('button', { name: 'Open sheet' });
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: 'Test sheet' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
    expect(screen.getByText('Sheet description')).toHaveAttribute(
      'id',
      dialog.getAttribute('aria-describedby'),
    );

    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('traps Tab focus inside the dialog and closes with the close button', async () => {
    const user = userEvent.setup();
    render(<SheetHarness />);
    await user.click(screen.getByRole('button', { name: 'Open sheet' }));

    const dialog = await screen.findByRole('dialog', { name: 'Test sheet' });
    expect(dialog).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Name')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('pulls focus back into the dialog when it escaped to the page', async () => {
    const user = userEvent.setup();
    render(<SheetHarness />);
    const trigger = screen.getByRole('button', { name: 'Open sheet' });
    await user.click(trigger);

    await screen.findByRole('dialog', { name: 'Test sheet' });
    trigger.focus();
    expect(trigger).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('keeps input focus when the parent re-renders with a new handler', async () => {
    const user = userEvent.setup();
    function RerenderHarness() {
      const [open, setOpen] = useState(true);
      const [value, setValue] = useState('');
      return (
        <Sheet open={open} onOpenChange={(next) => setOpen(next)}>
          <Sheet.Content>
            <Sheet.Header>
              <Sheet.Title>Reason</Sheet.Title>
            </Sheet.Header>
            <Sheet.Body>
              <label htmlFor="reason-input">Reason</label>
              <input
                id="reason-input"
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
            </Sheet.Body>
          </Sheet.Content>
        </Sheet>
      );
    }

    render(<RerenderHarness />);
    const input = await screen.findByRole('textbox', { name: 'Reason' });
    await user.click(input);
    await user.type(input, 'refund');

    expect(input).toHaveValue('refund');
    expect(input).toHaveFocus();
  });
});
