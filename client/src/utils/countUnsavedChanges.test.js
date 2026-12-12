import { describe, expect, it } from 'vitest';
import { countUnsavedChanges } from './countUnsavedChanges.js';

const a = { id: 'a', type: 'bar', title: 'Revenue', field: 'revenue' };
const b = { id: 'b', type: 'line', title: 'Orders', field: 'orders' };
const c = { id: 'c', type: 'kpi', title: 'Refunds', field: 'refunds' };
const saved = { datasetKey: 'sales', widgets: [a, b, c] };

const count = (changes) => countUnsavedChanges({ ...saved, ...changes }, saved);

describe('countUnsavedChanges', () => {
  it.each([
    ['nothing changed', {}, 0],
    ['equal widgets that are different objects', { widgets: [{ ...a }, { ...b }, { ...c }] }, 0],
    ['another dataset', { datasetKey: 'signups' }, 1],
    ['a widget added', { widgets: [a, b, c, { ...a, id: 'd' }] }, 1],
    ['a widget added at the start', { widgets: [{ ...a, id: 'd' }, a, b, c] }, 1],
    ['a widget removed from the middle', { widgets: [a, c] }, 1],
    ['only the type edited', { widgets: [{ ...a, type: 'kpi' }, b, c] }, 1],
    ['only the field edited', { widgets: [{ ...a, field: 'orders' }, b, c] }, 1],
    [
      'several fields of one widget edited',
      { widgets: [{ ...a, title: 'X', type: 'kpi' }, b, c] },
      1,
    ],
    ['two widgets edited', { widgets: [{ ...a, title: 'X' }, { ...b, title: 'Y' }, c] }, 2],
    ['a new order', { widgets: [b, a, c] }, 1],
    ['only spaces added around a title', { widgets: [{ ...a, title: ' Revenue ' }, b, c] }, 0],
  ])('counts %s', (_case, changes, expected) => {
    expect(count(changes)).toBe(expected);
  });

  it('adds up different kinds of change', () => {
    // Dataset, b removed, d added, a edited, a and c swapped.
    const widgets = [c, { ...a, title: 'X' }, { ...a, id: 'd' }];

    expect(count({ datasetKey: 'signups', widgets })).toBe(5);
  });

  it('counts everything in a draft of an empty dashboard', () => {
    const empty = { datasetKey: null, widgets: [] };

    expect(countUnsavedChanges(empty, empty)).toBe(0);
    expect(countUnsavedChanges(saved, empty)).toBe(4);
  });
});
