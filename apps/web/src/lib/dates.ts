/**
 * Local-timezone (IST-safe on Indian browsers) YYYY-MM-DD date helpers.
 * Avoids UTC skew from `new Date().toISOString().split('T')[0]` between 00:00 and 05:30 IST.
 */
export function getLocalIsoDate(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameLocalDate(
  isoA: string | undefined | null,
  targetYmd: string = getLocalIsoDate()
): boolean {
  if (!isoA) return false;
  return getLocalIsoDate(isoA) === targetYmd;
}

export function getLastNDaysLocal(n: number): { dateStr: string; label: string }[] {
  const result: { dateStr: string; label: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push({
      dateStr: getLocalIsoDate(d),
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
    });
  }
  return result;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const encoded = encodeURIComponent(message);
  if (!phone) {
    return `https://wa.me/?text=${encoded}`;
  }
  const digits = phone.replace(/\D/g, '');
  let normalized = digits;
  if (digits.length === 10) {
    normalized = `91${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    normalized = `91${digits.slice(1)}`;
  } else if (digits.length === 12 && digits.startsWith('91')) {
    normalized = digits;
  }
  if (!normalized || normalized.length < 10) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}
