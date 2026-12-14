import { getSofiaTodayInfo } from "@/components/pages/format-bg";
import { getAllEvents } from "@/lib/content";
import { HOME_EVENTS_LIMIT, HomeEventsBand } from "./HomeEventsBand";
import { selectEventsForLiveSplit } from "./event-schedule";
import { toEventSummary } from "./event-summary";

/** Server wrapper: loads the events the home page band can need on any day. */
export function HomeEvents() {
  const buildTodayIso = getSofiaTodayInfo().isoDate;
  const events = selectEventsForLiveSplit(
    getAllEvents(),
    buildTodayIso,
    HOME_EVENTS_LIMIT
  ).map(toEventSummary);

  return <HomeEventsBand events={events} buildTodayIso={buildTodayIso} />;
}
