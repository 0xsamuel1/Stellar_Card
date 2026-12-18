// Card number formatting and network detection helpers.

export type CardNetwork = 'visa' | 'mastercard' | 'stellar' | 'unknown';

// Format a raw card PAN into 4-digit spaced groups: #### #### #### ####
export function formatCardNumber(pan: string): string {
  const digits = pan.replace(/\D/g, '');
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

// Detect card network from BIN prefix.
// Visa: starts with 4. Mastercard: 51-55. Stellar Card: 9 (custom BIN).
export function detectCardNetwork(pan: string): CardNetwork {
  const digits = pan.replace(/\D/g, '');
  if (digits.length === 0) return 'unknown';
  if (digits.startsWith('4')) return 'visa';
  if (/^5[1-5]/.test(digits)) return 'mastercard';
  if (digits.startsWith('9')) return 'stellar';
  return 'unknown';
}

// Return the display label for a detected network.
export function networkLabel(network: CardNetwork): string {
  switch (network) {
    case 'visa': return 'Visa';
    case 'mastercard': return 'Mastercard';
    case 'stellar': return 'Stellar Card';
    default: return 'Card';
  }
}
