import { getSofiaDateIso } from "@/lib/sofia-date";
import { getAllEvents } from "@/lib/content";
import { HomeEventsBand } from "./HomeEventsBand";
import { HOME_EVENTS_LIMIT, selectEventsForLiveSplit } from "./event-schedule";
import { toEventSummary } from "./event-summary";

/** Server wrapper: loads the events the home page band can need on any day. */
export function HomeEvents() {
  const buildTodayIso = getSofiaDateIso();
  const events = selectEventsForLiveSplit(
    getAllEvents(),
    buildTodayIso,
    HOME_EVENTS_LIMIT
  ).map(toEventSummary);

  return <HomeEventsBand events={events} buildTodayIso={buildTodayIso} />;
}
