import { expect, it } from 'vitest';
import { formatUnsavedChanges, timeAgo } from './format.js';

const now = Date.parse('2026-01-02T12:00:00Z');

it.each([
  [0, 'no unsaved changes'],
  [1, '1 unsaved change'],
  [3, '3 unsaved changes'],
])('formats %i unsaved changes', (count, text) => {
  expect(formatUnsavedChanges(count)).toBe(text);
});

it.each([
  ['2026-01-02T11:59:30Z', 'just now'],
  ['2026-01-02T12:00:30Z', 'just now'], // The server's clock is ahead.
  ['2026-01-02T11:57:00Z', '3 min ago'],
  ['2026-01-02T10:00:00Z', '2 h ago'],
])('formats %s as "%s"', (date, text) => {
  expect(timeAgo(date, now)).toBe(text);
});

it('shows a date after a day', () => {
  expect(timeAgo('2026-01-01T11:00:00Z', now)).toMatch(/^on .*2026/);
});
