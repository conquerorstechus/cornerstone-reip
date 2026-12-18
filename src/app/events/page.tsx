import {
  EVENT_DESCRIPTION,
  EVENT_DISCLAIMER,
  PRESENTER_INTRO_LABEL,
  PRESENTER_INTRO_URL,
} from "../../lib/event-copy";
import {
  EVENT_HOST,
  LUMA_CALENDAR_URL,
  type LumaEvent,
  eventDisplay,
  isOnline,
  lumaEmbedUrl,
  lumaEvents,
  splitEvents,
} from "../../lib/event";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Weekly Top 10 Tampa Deals",
  description:
    "Once a week we rank every Tampa deal under $500K — condos, townhomes, single family homes, and land — and walk the strongest ones. Mondays, 7:30–8:00 PM.",
};

const navyButton =
  "flex min-h-12 w-full items-center justify-center rounded-xl bg-navy text-[15px] font-semibold text-white hover:bg-black";

function SubscribeButton({ className = "" }: { className?: string }) {
  return (
    <a href={LUMA_CALENDAR_URL} target="_blank" rel="noreferrer" className={`${navyButton} ${className}`}>
      Subscribe to the calendar
    </a>
  );
}

function EventRow({ event }: { event: LumaEvent }) {
  const when = eventDisplay(event);
  return (
    <li>
      <a
        href={event.url}
        target="_blank"
        rel="noreferrer"
        className="flex items-start gap-4 rounded-xl px-3 py-3 hover:bg-black/[0.03]"
      >
        <span className="w-24 shrink-0 text-sm font-medium text-taupe">{when.dateShort}</span>
        <span className="min-w-0">
          <span className="block text-[15px] font-medium text-navy">{event.title}</span>
          <span className="block text-sm text-taupe">{isOnline(event) ? "Online" : event.location}</span>
        </span>
      </a>
    </li>
  );
}

export default async function EventPage() {
  const { upcoming, past } = splitEvents(await lumaEvents());
  const [event, ...moreUpcoming] = upcoming;
  const when = event ? eventDisplay(event) : null;
  const isWeeklyTop10 = event ? /top 10/i.test(event.title) : false;

  return (
    <div className="mx-auto max-w-5xl">
      {event && when ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <article>
            <div className="overflow-hidden rounded-3xl bg-[linear-gradient(145deg,#5b21b6_0%,#db2777_55%,#fb7185_100%)] px-6 py-8 text-white shadow-[0_12px_40px_rgba(91,33,182,0.25)] sm:px-8 sm:py-10">
              <div className="inline-flex flex-col items-center rounded-2xl bg-white px-4 py-2 text-navy">
                <span className="text-[11px] font-bold tracking-[0.16em] text-magenta-dark">{when.weekdayShort}</span>
                <span className="text-2xl font-bold leading-none">{when.dayNum}</span>
                <span className="text-[11px] font-semibold tracking-wide text-taupe">{when.monthShort}</span>
              </div>
              <h1 className="mt-6 max-w-xl text-2xl font-semibold leading-tight tracking-tight sm:mt-8 sm:text-4xl">
                {event.title}
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-white/90">{when.whenLabel}</p>
            </div>

            <div className="mt-6 max-w-xl space-y-4 text-[15px] leading-relaxed text-ink/80">
              {isWeeklyTop10 ? (
                EVENT_DESCRIPTION.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
              ) : (
                <p>Full details and agenda are on the Luma event page.</p>
              )}
              <p>
                Presenter Intro:{" "}
                <a href={PRESENTER_INTRO_URL} target="_blank" rel="noreferrer" className="font-semibold text-blue underline">
                  {PRESENTER_INTRO_LABEL}
                </a>
              </p>
              <p className="text-[12px] leading-relaxed text-taupe">Disclaimer: {EVENT_DISCLAIMER}</p>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
                SK
              </div>
              <div>
                <p className="text-sm font-semibold text-navy">Hosted by {EVENT_HOST}</p>
                <p className="text-sm text-taupe">REIP · Greater Tampa</p>
              </div>
            </div>

            <dl className="mt-6 space-y-3 text-sm text-ink/80">
              <div>
                <dt className="text-xs font-semibold tracking-wide text-taupe uppercase">When</dt>
                <dd className="mt-0.5 font-medium text-navy">{when.whenLabel}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wide text-taupe uppercase">Where</dt>
                <dd className="mt-0.5">
                  {isOnline(event)
                    ? "Online. Luma emails the meeting link and a calendar invite when you register."
                    : event.location}
                </dd>
              </div>
            </dl>
          </article>

          <aside className="rounded-2xl bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-black/5 sm:p-6">
            <h2 className="text-lg font-semibold text-navy">Register</h2>
            <p className="mt-1 text-sm text-taupe">Registration is handled on Luma.</p>
            <iframe
              src={lumaEmbedUrl(event)}
              title={`Register for ${event.title}`}
              className="mt-4 h-[450px] w-full rounded-xl border border-line"
              allow="fullscreen; payment"
            />
            <a href={event.url} target="_blank" rel="noreferrer" className={`${navyButton} mt-4`}>
              Open on Luma
            </a>
            <p className="mt-5 text-sm text-taupe">Get every new session by email:</p>
            <SubscribeButton className="mt-2 bg-white text-navy ring-1 ring-navy hover:bg-navy hover:text-white" />
          </aside>
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-8 text-center shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-black/5">
          <h1 className="text-2xl font-semibold text-navy">The next session will be posted soon</h1>
          <p className="mx-auto mt-3 max-w-md text-[15px] text-ink/70">
            Subscribe to the Luma calendar and you’ll get an email as soon as the next one is scheduled.
          </p>
          <SubscribeButton className="mx-auto mt-6 max-w-xs" />
        </div>
      )}

      {moreUpcoming.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-navy">More upcoming</h2>
          <ul className="mt-3 divide-y divide-line">
            {moreUpcoming.map((item) => (
              <EventRow key={item.id} event={item} />
            ))}
          </ul>
        </section>
      ) : null}

      {past.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-navy">Past events ({past.length})</h2>
          <ul className="mt-3 divide-y divide-line">
            {past.map((item) => (
              <EventRow key={item.id} event={item} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
