const PREFIX = /^[A-Z]{1,2}$/;
const SERIAL = /^\d{6}$/;
const CANONICAL = /^([A-Z]{1,2})(\d{6})\(([0-9A])\)$/;

function characterValue(character: string): number {
  if (character === ' ') return 36;
  if (character >= 'A' && character <= 'Z') return character.charCodeAt(0) - 55;
  return Number(character);
}

export function hkidCheckDigit(prefix: string, serial: string): string {
  const letters = prefix.toUpperCase();
  if (!PREFIX.test(letters) || !SERIAL.test(serial)) {
    throw new Error('HKID prefix or serial is invalid');
  }

  const body = `${letters.length === 1 ? ` ${letters}` : letters}${serial}`;
  const weights = [9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let index = 0; index < body.length; index += 1) {
    sum += characterValue(body.charAt(index)) * weights[index];
  }
  const check = (11 - (sum % 11)) % 11;
  return check === 10 ? 'A' : String(check);
}

export function formatHkid(prefix: string, serial: string): string {
  const letters = prefix.toUpperCase();
  return `${letters}${serial}(${hkidCheckDigit(letters, serial)})`;
}

/**
 * Masks a Hong Kong identity number for callers who are not admins.
 * A123456(3) becomes A****456: the prefix, four asterisks, and the last
 * three digits of the serial. The check digit is omitted.
 */
export function maskHkid(hkid: string): string {
  const match = hkid.trim().toUpperCase().match(CANONICAL);
  if (!match) {
    const compact = hkid.replace(/[^A-Za-z0-9]/g, '');
    if (compact.length <= 4) return '****';
    return `${compact[0]}****${compact.slice(-3)}`;
  }

  const [, letters, serial] = match;
  return `${letters}****${serial.slice(-3)}`;
}
