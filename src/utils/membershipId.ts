const SAFE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateUniqueMembershipId(year = new Date().getFullYear()): string {
  const randomBytes = new Uint8Array(6);
  crypto.getRandomValues(randomBytes);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += SAFE_ALPHABET[randomBytes[i] % SAFE_ALPHABET.length];
  }
  return `MTH-${year}-${suffix}`;
}

export function computeExpiryIso(months = 12): string {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toISOString().split('T')[0];
}

export function formatDisplayDate(
  timestampOrIso: { toDate?: () => Date } | string | null | undefined,
): string {
  if (!timestampOrIso) return '—';
  if (typeof timestampOrIso === 'string') {
    const parsed = new Date(timestampOrIso);
    if (Number.isNaN(parsed.getTime())) return timestampOrIso;
    return parsed.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  if (typeof timestampOrIso.toDate === 'function') {
    return timestampOrIso.toDate().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return '—';
}
