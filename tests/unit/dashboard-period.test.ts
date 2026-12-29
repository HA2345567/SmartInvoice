import { describe, expect, test } from 'bun:test';
import { dashboardDate, inDashboardPeriod } from '../../lib/dashboard-period';

describe('dashboard date ranges', () => {
  const now = new Date(2026, 11, 17, 10, 0);
  test('includes the first and last calendar days and excludes dates outside', () => {
    expect(inDashboardPeriod('2026-12-11', 7, now)).toBe(true);
    expect(inDashboardPeriod('2026-12-17', 7, now)).toBe(true);
    expect(inDashboardPeriod('2026-12-10', 7, now)).toBe(false);
    expect(inDashboardPeriod('2026-12-18', 7, now)).toBe(false);
  });
  test('rejects missing and invalid dates', () => {
    expect(inDashboardPeriod(null, 30, now)).toBe(false);
    expect(dashboardDate('2026-02-30')).toBeNull();
  });
});