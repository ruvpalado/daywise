export type CalendarItem = {
  id: string;
  summary: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  status?: string;
  transparency?: string;
  attendees?: { self?: boolean; responseStatus?: string }[];
};

export function conflicts(events: CalendarItem[]): Set<string> {
  const result = new Set<string>();
  // All-day dates have calendar-specific time zones; do not infer timed conflicts from them.
  const timed = events.filter(
    (e) =>
      e.status !== "cancelled" &&
      e.transparency !== "transparent" &&
      !e.attendees?.some((a) => a.self && a.responseStatus === "declined") &&
      e.start?.dateTime &&
      e.end?.dateTime &&
      Number.isFinite(Date.parse(e.start.dateTime)) &&
      Number.isFinite(Date.parse(e.end.dateTime)) &&
      Date.parse(e.start.dateTime) < Date.parse(e.end.dateTime),
  );
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i],
        b = timed[j];
      if (
        Date.parse(a.start!.dateTime!) < Date.parse(b.end!.dateTime!) &&
        Date.parse(b.start!.dateTime!) < Date.parse(a.end!.dateTime!)
      ) {
        result.add(a.id);
        result.add(b.id);
      }
    }
  }
  return result;
}
export function safeText(value: unknown, fallback: string, max = 500): string {
  return typeof value === "string" && value ? value.slice(0, max) : fallback;
}
