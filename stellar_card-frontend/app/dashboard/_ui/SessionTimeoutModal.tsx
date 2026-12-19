'use client';

import { Modal } from './Modal';
import { Button } from './Button';
import { SESSION_COUNTDOWN_START } from '../_lib/useSessionTimeout';

interface SessionTimeoutModalProps {
  open: boolean;
  secondsLeft: number;
  onStayLoggedIn: () => void;
}

export function SessionTimeoutModal({
  open,
  secondsLeft,
  onStayLoggedIn,
}: SessionTimeoutModalProps) {
  const pct = Math.max(0, Math.min(1, secondsLeft / SESSION_COUNTDOWN_START));
  const isUrgent = secondsLeft <= 30;

  return (
    <Modal
      open={open}
      onClose={onStayLoggedIn}
      title="Your session is about to expire"
      description="You will be automatically signed out when the timer reaches zero."
      role="alertdialog"
      closeOnBackdropClick={false}
      closeOnEscape={false}
      showCloseButton={false}
      size="sm"
      footer={
        <Button variant="primary" onClick={onStayLoggedIn}>
          Stay Logged In
        </Button>
      }
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
          padding: '0.5rem 0',
        }}
      >
        {/* Circular countdown */}
        <div style={{ position: 'relative', width: 72, height: 72 }}>
          <svg
            width={72}
            height={72}
            viewBox="0 0 72 72"
            aria-hidden="true"
            style={{ transform: 'rotate(-90deg)' }}
          >
            <circle
              cx={36}
              cy={36}
              r={30}
              fill="none"
              stroke="var(--border)"
              strokeWidth={6}
            />
            <circle
              cx={36}
              cy={36}
              r={30}
              fill="none"
              stroke={isUrgent ? 'var(--red)' : 'var(--green)'}
              strokeWidth={6}
              strokeDasharray={`${2 * Math.PI * 30}`}
              strokeDashoffset={`${2 * Math.PI * 30 * (1 - pct)}`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.3s' }}
            />
          </svg>
          <span
            aria-live="polite"
            aria-label={`${secondsLeft} seconds remaining`}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-mono)',
              fontSize: '1.1rem',
              fontWeight: 700,
              color: isUrgent ? 'var(--red)' : 'var(--fg)',
            }}
          >
            {secondsLeft}
          </span>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '0.82rem',
            color: 'var(--fg-dim)',
            textAlign: 'center',
            lineHeight: 1.5,
          }}
        >
          Click <strong>Stay Logged In</strong> to extend your session, or wait to be
          signed out automatically.
        </p>
      </div>
    </Modal>
  );
}
