import { formatHkid, hkidCheckDigit, maskHkid } from './hkid.js';

describe('HKID helpers', () => {
  it('computes the check digit for A123456', () => {
    expect(hkidCheckDigit('A', '123456')).toBe('3');
    expect(formatHkid('a', '123456')).toBe('A123456(3)');
  });

  it('masks a canonical number and drops the check digit', () => {
    expect(maskHkid('A123456(3)')).toBe('A****456');
    expect(maskHkid('ab123456(0)')).toBe('AB****456');
  });

  it('still masks values that are not in canonical form', () => {
    expect(maskHkid('ZZ999888')).toBe('Z****888');
    expect(maskHkid('ZZ')).toBe('****');
  });
});
