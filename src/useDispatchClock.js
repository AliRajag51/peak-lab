import { useEffect, useState } from "react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const CUTOFF = 18 * 3600;

/* Same-day shipping cut-off: 6pm ET, Monday to Friday. */
export default function useDispatchClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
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
