import { describe, expect, it } from 'vitest';
import { DESK_ITEMS, DESK_MODES } from '@/data/my-desk';

describe('My Desk Workspace data integrity', () => {
  it('defines all 5 interactive desk items with exact telemetry titles and bounds', () => {
    expect(DESK_ITEMS).toHaveLength(5);
    expect(DESK_ITEMS.map((item) => item.id)).toEqual([
      'laptop',
      'notebook',
      'f1-car',
      'mug',
      'headphones',
    ]);
    expect(DESK_ITEMS.map((item) => item.title)).toEqual([
      'D:\\ Workspace',
      'Striver A2Z Grind',
      'Off the Clock',
      'Berhampur HQ · Live IST',
      'Focus Mode',
    ]);
    for (const item of DESK_ITEMS) {
      expect(item.description.length).toBeGreaterThan(20);
      expect(item.tooltipAnchor.leftPct).toBeGreaterThanOrEqual(0);
      expect(item.tooltipAnchor.leftPct).toBeLessThanOrEqual(80);
      expect(item.tooltipAnchor.topPct).toBeGreaterThanOrEqual(0);
      expect(item.tooltipAnchor.topPct).toBeLessThanOrEqual(80);
    }
  });

  it('defines all 4 desk modes', () => {
    expect(DESK_MODES).toHaveLength(4);
    expect(DESK_MODES.map((m) => m.label)).toEqual([
      'Daylight Build',
      '2 AM Ship Mode',
      'DSA Grind',
      'Race Weekend',
    ]);
  });
});
