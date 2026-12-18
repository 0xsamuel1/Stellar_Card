import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState } from '../components/EmptyState';

const meta: Meta<typeof EmptyState> = {
  title: 'Components/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  argTypes: {
    compact: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof EmptyState>;

export const Default: Story = {
  args: {
    title: 'No agents yet',
    description: 'Create your first agent to start issuing virtual cards.',
  },
};

export const WithAction: Story = {
  args: {
    title: 'No orders found',
    description: 'Place an order to get started.',
    action: <button style={{ padding: '0.5rem 1rem', borderRadius: 6, background: 'var(--green-muted)', color: 'var(--green)', border: '1px solid var(--green-border)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>Place order</button>,
  },
};

export const Compact: Story = {
  args: {
    title: 'No data',
    compact: true,
  },
};

export const WithIcon: Story = {
  args: {
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    title: 'No documents',
    description: 'Upload documents to get started.',
  },
};

/** Orders empty state used on /dashboard/orders when the list is empty. */
export const OrdersEmptyState: Story = {
  args: {
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
    title: 'No orders found',
    description:
      'Orders appear here the moment an agent creates one — live over SSE. Create a test order to get started.',
    action: (
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          type="button"
          style={{
            padding: '0.5rem 0.85rem',
            borderRadius: 6,
            background: 'var(--green-muted)',
            color: 'var(--green)',
            border: '1px solid var(--green-border)',
            cursor: 'pointer',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}
        >
          Create Order
        </button>
        <button
          type="button"
          style={{
            padding: '0.5rem 0.85rem',
            borderRadius: 6,
            background: 'var(--surface)',
            color: 'var(--fg)',
            border: '1px solid var(--border)',
            cursor: 'pointer',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}
        >
          View Documentation
        </button>
      </div>
    ),
  },
};
