import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FreezeCardModal } from './FreezeCardModal';

describe('FreezeCardModal', () => {
  it('shows Freeze Card button when not frozen', () => {
    render(<FreezeCardModal isFrozen={false} onToggle={vi.fn()} />);
    expect(screen.getByLabelText('Freeze card')).toBeDefined();
  });

  it('shows Unfreeze Card button when frozen', () => {
    render(<FreezeCardModal isFrozen={true} onToggle={vi.fn()} />);
    expect(screen.getByLabelText('Unfreeze card')).toBeDefined();
  });

  it('opens confirmation modal on click', () => {
    render(<FreezeCardModal isFrozen={false} onToggle={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('Freeze card'));
    expect(screen.getByText('Freeze Card')).toBeDefined();
    expect(screen.getByRole('alertdialog')).toBeDefined();
  });

  it('calls onToggle(true) when confirming freeze', () => {
    const onToggle = vi.fn();
    render(<FreezeCardModal isFrozen={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByLabelText('Freeze card'));
    fireEvent.click(screen.getByText('Freeze'));
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('calls onToggle(false) when confirming unfreeze', () => {
    const onToggle = vi.fn();
    render(<FreezeCardModal isFrozen={true} onToggle={onToggle} />);
    fireEvent.click(screen.getByLabelText('Unfreeze card'));
    fireEvent.click(screen.getByText('Unfreeze'));
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('closes modal on Cancel without toggling', () => {
    const onToggle = vi.fn();
    render(<FreezeCardModal isFrozen={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByLabelText('Freeze card'));
    fireEvent.click(screen.getByText('Cancel'));
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('shows frozen overlay when frozen', () => {
    render(
      <FreezeCardModal isFrozen={true} onToggle={vi.fn()}>
        {(frozen) => <div data-testid="card-face">{frozen ? 'frozen' : 'active'}</div>}
      </FreezeCardModal>
    );
    expect(screen.getByText('Card Frozen')).toBeDefined();
    expect(screen.getByRole('status')).toBeDefined();
  });

  it('does not show frozen overlay when not frozen', () => {
    render(
      <FreezeCardModal isFrozen={false} onToggle={vi.fn()}>
        {(frozen) => <div data-testid="card-face">{frozen ? 'frozen' : 'active'}</div>}
      </FreezeCardModal>
    );
    expect(screen.queryByText('Card Frozen')).toBeNull();
  });
});
