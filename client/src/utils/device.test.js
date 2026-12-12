import { describe, expect, it } from 'vitest';
import { getDeviceLabel } from './device.js';

const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const WINDOWS_CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

describe('getDeviceLabel', () => {
  it.each([
    ['Chrome on Windows', WINDOWS_CHROME, 0],
    ['Edge on Windows', `${WINDOWS_CHROME} Edg/130.0.0.0`, 0],
    [
      'Firefox on Linux',
      'Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0',
      0,
    ],
    [
      'Chrome on Android',
      'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      5,
    ],
    ['Safari on Mac', MAC_SAFARI, 0],
    ['Safari on iPad', MAC_SAFARI, 5],
    ['Browser on unknown device', '', 0],
  ])('recognises %s', (label, userAgent, maxTouchPoints) => {
    expect(getDeviceLabel({ userAgent, maxTouchPoints })).toBe(label);
  });
});
