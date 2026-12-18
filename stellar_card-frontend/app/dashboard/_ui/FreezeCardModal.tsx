'use client';

// Freeze / Unfreeze virtual card toggle with confirmation modal and frozen overlay.

import { useState, useCallback, type ReactNode } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';

export interface FreezeCardModalProps {
  /** Current frozen state of the card. */
  isFrozen: boolean;
  /** Called when user confirms freeze/unfreeze. */
  onToggle: (frozen: boolean) => void;
  /** Card label shown in the confirmation dialog. */
  cardLabel?: string;
  /** Render prop for the card face — receives `frozen` to show overlay. */
  children?: (frozen: boolean) => ReactNode;
}

export function FreezeCardModal({
  isFrozen,
  onToggle,
  cardLabel = 'this card',
  children,
}: FreezeCardModalProps) {
  const [frozen, setFrozen] = useState(isFrozen);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingFrozen, setPendingFrozen] = useState(false);

  const handleClick = useCallback(() => {
    setPendingFrozen(!frozen);
    setShowConfirm(true);
  }, [frozen]);

  const handleConfirm = useCallback(() => {
    setFrozen(pendingFrozen);
    onToggle(pendingFrozen);
    setShowConfirm(false);
  }, [pendingFrozen, onToggle]);

  const handleCancel = useCallback(() => {
    setShowConfirm(false);
  }, []);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {/* Toggle button */}
      <Button
        variant={frozen ? 'primary' : 'secondary'}
        size="sm"
        onClick={handleClick}
        aria-label={frozen ? 'Unfreeze card' : 'Freeze card'}
      >
        {frozen ? 'Unfreeze Card' : 'Freeze Card'}
      </Button>

      {/* Card face with frozen overlay */}
      {children && (
        <div style={{ position: 'relative' }}>
          {children(frozen)}
          {frozen && (
            <div
              aria-label="Card frozen"
              role="status"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(180, 220, 255, 0.25)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
                borderRadius: 8,
                border: '1px solid rgba(180, 220, 255, 0.5)',
              }}
            >
              <span
                style={{
                  background: 'rgba(255, 255, 255, 0.85)',
                  color: '#1e3a5f',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '0.3rem 0.75rem',
                  borderRadius: 20,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                Card Frozen
              </span>
            </div>
          )}
        </div>
      )}

      {/* Confirmation modal */}
      <Modal
        open={showConfirm}
        onClose={handleCancel}
        title={pendingFrozen ? 'Freeze Card' : 'Unfreeze Card'}
        description={
          pendingFrozen
            ? `Freeze ${cardLabel}? Card reveal and spend actions will be disabled.`
            : `Unfreeze ${cardLabel}? Card will resume normal operation.`
        }
        role="alertdialog"
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              variant={pendingFrozen ? 'danger' : 'primary'}
              size="sm"
              onClick={handleConfirm}
            >
              {pendingFrozen ? 'Freeze' : 'Unfreeze'}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--fg-dim)' }}>
          {pendingFrozen
            ? 'The card will be immediately restricted from new transactions.'
            : 'The card will be restored to active status immediately.'}
        </p>
      </Modal>
    </div>
  );
}
