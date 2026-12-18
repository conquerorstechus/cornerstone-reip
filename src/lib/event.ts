/**
 * Events are hosted on Luma. The /events page reads the calendar's public
 * iCal feed, so creating an event on Luma is all it takes to publish it here.
 */
export const LUMA_CALENDAR_ID = "cal-mUvfRQDEGuRGLuL";
export const LUMA_CALENDAR_URL = "https://luma.com/trei";
const LUMA_ICS_URL = `https://api.lu.ma/ics/get?entity=calendar&id=${LUMA_CALENDAR_ID}`;

export const EVENT_TIME_ZONE = "America/New_York";
export const EVENT_HOST = "Sam Kasimalla";

export type LumaEvent = {
  id: string;
  url: string;
  title: string;
  start: string;
  end: string;
  location: string;
};

/** Undo RFC 5545 line folding and text escaping. */
function unfold(ics: string): string[] {
  return ics.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

function unescapeText(value: string): string {
  return value.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
}

function icsDate(value: string): string {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!m) return "";
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])).toISOString();
}

export function parseLumaIcs(ics: string): LumaEvent[] {
  const events: LumaEvent[] = [];
  let current: Record<string, string> | null = null;

  for (const line of unfold(ics)) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) {
        const id = (current.UID ?? "").replace(/@.*$/, "");
        const description = unescapeText(current.DESCRIPTION ?? "");
        const url = description.match(/https:\/\/luma\.com\/[A-Za-z0-9-]+/)?.[0] ?? `https://luma.com/event/${id}`;
        const start = icsDate(current.DTSTART ?? "");
        const end = icsDate(current.DTEND ?? "");
        if (id && start && end) {
          events.push({
            id,
            url,
            title: unescapeText(current.SUMMARY ?? ""),
            start,
            end,
            location: unescapeText(current.LOCATION ?? ""),
          });
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(";")[0];
    current[key] = line.slice(idx + 1);
  }

  return events.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/** All public events on the Luma calendar, oldest first. Empty if Luma is unreachable. */
export async function lumaEvents(): Promise<LumaEvent[]> {
  try {
    const res = await fetch(LUMA_ICS_URL, { next: { revalidate: 900 } });
    if (!res.ok) return [];
    return parseLumaIcs(await res.text());
  } catch (err) {
    console.error("Luma calendar feed failed", err);
    return [];
  }
}

export function splitEvents(events: LumaEvent[], now = new Date()) {
  const t = now.getTime();
  const upcoming = events.filter((e) => Date.parse(e.end) > t);
  const past = events.filter((e) => Date.parse(e.end) <= t).reverse();
  return { upcoming, past };
}

export function lumaEmbedUrl(event: LumaEvent): string {
  return `https://luma.com/embed/event/${event.id}/simple`;
}

export function isOnline(event: LumaEvent): boolean {
  return event.location.startsWith("https://");
}

export type EventDisplay = {
  weekdayShort: string;
  monthShort: string;
  dayNum: string;
  dateShort: string;
  whenLabel: string;
};

export function eventDisplay(event: LumaEvent): EventDisplay {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const fmt = (opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { timeZone: EVENT_TIME_ZONE, ...opts });

  const dateLine = fmt({ weekday: "long", month: "long", day: "numeric" }).format(start);
  const startTime = fmt({ hour: "numeric", minute: "2-digit" }).format(start);
  const endTime = fmt({ hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(end);
  const sameDay = fmt({ year: "numeric", month: "numeric", day: "numeric" });
  const multiDay = sameDay.format(start) !== sameDay.format(end);

  return {
    weekdayShort: fmt({ weekday: "short" }).format(start).toUpperCase(),
    monthShort: fmt({ month: "short" }).format(start).toUpperCase(),
    dayNum: fmt({ day: "numeric" }).format(start),
    dateShort: fmt({ month: "short", day: "numeric", year: "numeric" }).format(start),
    whenLabel: multiDay
      ? `${dateLine} – ${fmt({ weekday: "long", month: "long", day: "numeric" }).format(end)}`
      : `${dateLine} · ${startTime} – ${endTime}`,
  };
}
