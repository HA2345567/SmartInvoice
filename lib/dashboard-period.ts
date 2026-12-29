/** Treat date-only business dates as local calendar dates, not UTC instants. */
export function dashboardDate(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (match && (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3]))) return null;
  return date;
}

export function inDashboardPeriod(value: string | null | undefined, days: number, now = new Date()): boolean {
  const date = dashboardDate(value);
  if (!date) return false;
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - (days - 1));
  const until = new Date(now);
  until.setHours(24, 0, 0, 0);
  return date >= from && date < until;
}