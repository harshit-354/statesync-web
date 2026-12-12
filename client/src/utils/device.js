import { createId } from './createId.js';

const DEVICE_KEY = 'deviceId';

// One id per browser, made on first use. It isn't a secret or a fingerprint, it
// only lets the app tell "I wrote this" apart from "another device wrote this".
export function getDeviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = createId();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

// Order matters in both lists, because browsers name each other: Edge's user
// agent also contains "Chrome", and Chrome's also contains "Safari".
const BROWSERS = [
  ['Edg', 'Edge'],
  ['Firefox', 'Firefox'],
  ['FxiOS', 'Firefox'],
  ['Chrome', 'Chrome'],
  ['CriOS', 'Chrome'],
  ['Safari', 'Safari'],
];
const SYSTEMS = [
  ['iPad', 'iPad'],
  ['iPhone', 'iPhone'],
  ['Android', 'Android'],
  ['Windows', 'Windows'],
  ['Mac OS', 'Mac'],
  ['Linux', 'Linux'],
];

// For people to read, such as "Chrome on Windows". Nothing depends on it.
export function getDeviceLabel({ userAgent, maxTouchPoints } = navigator) {
  const find = (list, fallback) => list.find(([text]) => userAgent.includes(text))?.[1] ?? fallback;

  const system = find(SYSTEMS, 'unknown device');
  // iPads claim to be Macs, but no Mac has a touch screen.
  const isIpad = system === 'Mac' && maxTouchPoints > 1;

  return `${find(BROWSERS, 'Browser')} on ${isIpad ? 'iPad' : system}`;
}
