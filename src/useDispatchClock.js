import { useContext, useEffect, useState } from "react";
import { Place, useHydrated } from "./router";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const CUTOFF = 18 * 3600;

/* Same-day shipping cut-off: 6pm ET, Monday to Friday. */
export default function useDispatchClock() {
  // The server's page starts from the server's time, then the visitor's clock takes over.
  const place = useContext(Place);
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => (hydrated ? new Date() : new Date(place.now)));
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "long",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value])
  );

  const seconds =
    Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  const day = DAYS.indexOf(parts.weekday);
  const isWeekday = (index) => index >= 1 && index <= 5;
  const shipsToday = isWeekday(day) && seconds < CUTOFF;
  const left = Math.max(0, CUTOFF - seconds);
  const pad = (value) => String(value).padStart(2, "0");

  let ahead = 1;
  while (!isWeekday((day + ahead) % 7)) ahead += 1;

  return {
    shipsToday,
    // The day an order placed now leaves, in plain words.
    shipsOn: shipsToday ? "today" : ahead === 1 ? "tomorrow" : DAYS[(day + ahead) % 7],
    countdown: `${pad(Math.floor(left / 3600))}:${pad(
      Math.floor((left % 3600) / 60)
    )}:${pad(left % 60)}`,
    // Share of the shipping day (midnight → 6pm) already gone.
    progress: shipsToday ? Math.min(1, seconds / CUTOFF) : 1,
  };
}
