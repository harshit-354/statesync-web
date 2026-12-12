import { describe, expect, it } from 'vitest';
import { builderReducer, createBuilderState } from './builderReducer.js';

const a = { id: 'a', type: 'bar', title: 'Revenue', field: 'revenue' };
const b = { id: 'b', type: 'line', title: 'Orders', field: 'orders' };
const c = { id: 'c', type: 'kpi', title: 'Refunds', field: 'refunds' };

const start = createBuilderState({ name: 'Q4', datasetKey: 'sales', widgets: [a, b, c] });
const ids = (state) => state.draft.widgets.map((widget) => widget.id);

describe('builderReducer', () => {
  it('starts on step 1 with the saved dataset and widgets', () => {
    expect(start).toEqual({
      workflowStep: 1,
      selectedWidgetId: null,
      draft: { datasetKey: 'sales', widgets: [a, b, c] },
    });
  });

  it('continues from a restored state, without its sync fields', () => {
    const working = {
      workflowStep: 2,
      selectedWidgetId: 'a',
      draft: { datasetKey: 'sales', widgets: [a] },
    };
    const dashboard = { datasetKey: null, widgets: [] };

    expect(createBuilderState(dashboard, { ...working, version: 4, scrollY: 90 })).toEqual(working);
  });

  it('changes step without touching the draft', () => {
    const next = builderReducer(start, { type: 'stepChanged', step: 2 });

    expect(next.workflowStep).toBe(2);
    expect(next.draft).toBe(start.draft);
  });

  it('keeps widgets on a dataset change and replaces only missing fields', () => {
    const dataset = { key: 'other', fields: [{ key: 'visitors' }, { key: 'orders' }] };
    const next = builderReducer(start, { type: 'datasetChosen', dataset });

    expect(next.draft.datasetKey).toBe('other');
    expect(next.draft.widgets).toEqual([
      { ...a, field: 'visitors' },
      b, // "orders" exists in both
      { ...c, field: 'visitors' },
    ]);
  });

  it('adds a widget at the end and selects it', () => {
    const next = builderReducer(start, { type: 'widgetAdded', widget: { ...a, id: 'd' } });

    expect(ids(next)).toEqual(['a', 'b', 'c', 'd']);
    expect(next.selectedWidgetId).toBe('d');
  });

  it('updates one widget without changing the previous state', () => {
    const next = builderReducer(start, {
      type: 'widgetUpdated',
      id: 'b',
      changes: { title: 'New' },
    });

    expect(next.draft.widgets).toEqual([a, { ...b, title: 'New' }, c]);
    expect(start.draft.widgets[1]).toEqual(b);
  });

  it('clears the selection only when the selected widget is removed', () => {
    const selected = builderReducer(start, { type: 'widgetSelected', id: 'b' });

    const otherRemoved = builderReducer(selected, { type: 'widgetRemoved', id: 'a' });
    expect(ids(otherRemoved)).toEqual(['b', 'c']);
    expect(otherRemoved.selectedWidgetId).toBe('b');

    const selectedRemoved = builderReducer(selected, { type: 'widgetRemoved', id: 'b' });
    expect(selectedRemoved.selectedWidgetId).toBeNull();
  });

  it('moves a widget up and down', () => {
    expect(ids(builderReducer(start, { type: 'widgetMoved', id: 'b', offset: -1 }))).toEqual([
      'b',
      'a',
      'c',
    ]);
    expect(ids(builderReducer(start, { type: 'widgetMoved', id: 'b', offset: 1 }))).toEqual([
      'a',
      'c',
      'b',
    ]);
  });

  it('ignores a move past either end', () => {
    expect(builderReducer(start, { type: 'widgetMoved', id: 'a', offset: -1 })).toBe(start);
    expect(builderReducer(start, { type: 'widgetMoved', id: 'c', offset: 1 })).toBe(start);
  });

  it('throws on an unknown action, so a typo is noticed', () => {
    expect(() => builderReducer(start, { type: 'widgetAded' })).toThrow('widgetAded');
  });
});
