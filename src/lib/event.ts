/**
 * Events are hosted on Luma. We publish one event at a time: when the next
 * session is created on Luma, update LUMA_EVENT below.
 */
export const LUMA_CALENDAR_URL = "https://luma.com/calendar/cal-mUvfRQDEGuRGLuL";

export const EVENT_TIME_ZONE = "America/New_York";
export const EVENT_HOST = "Sam Kasimalla";

export type LumaEvent = {
  id: string;
  url: string;
  title: string;
  start: string;
  end: string;
};

export const LUMA_EVENT: LumaEvent = {
  id: "evt-PaFCWZuxLFKYFWr",
  url: "https://luma.com/ye8z9mwd",
  title: "Weekly Top 10 Tampa Deals: Condos, Townhomes, SFH and Land",
  start: "2026-12-08T00:30:00.000Z",
  end: "2026-12-08T01:00:00.000Z",
};

export function lumaEmbedUrl(event: LumaEvent): string {
  return `https://luma.com/embed/event/${event.id}/simple`;
}

export type EventDisplay = {
  weekdayShort: string;
  monthShort: string;
  dayNum: string;
  whenLabel: string;
  isPast: boolean;
};

export function eventDisplay(event: LumaEvent, now = new Date()): EventDisplay {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const fmt = (opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone: EVENT_TIME_ZONE, ...opts });

  const dateLine = fmt({ weekday: "long", month: "long", day: "numeric" }).format(start);
  const startTime = fmt({ hour: "numeric", minute: "2-digit" }).format(start);
  const endTime = fmt({ hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(end);

  return {
    weekdayShort: fmt({ weekday: "short" }).format(start).toUpperCase(),
    monthShort: fmt({ month: "short" }).format(start).toUpperCase(),
    dayNum: fmt({ day: "numeric" }).format(start),
    whenLabel: `${dateLine} · ${startTime} – ${endTime}`,
    isPast: end.getTime() <= now.getTime(),
  };
}
