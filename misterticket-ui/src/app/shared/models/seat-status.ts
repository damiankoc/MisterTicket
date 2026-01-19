export type SeatStatusNormalized = 'Free' | 'TemporarilyReserved' | 'Sold' | 'Unknown';

export function normalizeSeatStatus(status: any): SeatStatusNormalized {
  if (status === 0 || status === 'Free') return 'Free';
  if (status === 1 || status === 'TemporarilyReserved') return 'TemporarilyReserved';
  if (status === 2 || status === 'Sold') return 'Sold';
  return 'Unknown';
}

export function isFreeStatus(status: any): boolean {
  return normalizeSeatStatus(status) === 'Free';
}

export function isTempStatus(status: any): boolean {
  return normalizeSeatStatus(status) === 'TemporarilyReserved';
}

export function isSoldStatus(status: any): boolean {
  return normalizeSeatStatus(status) === 'Sold';
}
