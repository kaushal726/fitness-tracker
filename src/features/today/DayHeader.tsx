import { formatDate, formatDayLabel } from "../../lib/dates.ts";
import { ProfileButton } from "../../app/ProfileButton.tsx";
import { Button } from "../../ui/Button";
import { ScreenHeader } from "../../ui/ScreenHeader";
import { StreakChip } from "./StreakChip.tsx";

const MORNING_UNTIL = 12;
const AFTERNOON_UNTIL = 17;

function greeting(hour: number): string {
  if (hour < MORNING_UNTIL) return "Good morning";
  return hour < AFTERNOON_UNTIL ? "Good afternoon" : "Good evening";
}

interface Props {
  date: string;
  today: string;
  name: string;
  /** Days in a row with something logged. */
  streak: number;
  onBackToToday: () => void;
}

/** A greeting on today; the day's name on any other day. Always one line each, whatever the name's length. */
export function DayHeader({ date, today, name, streak, onBackToToday }: Props) {
  if (date !== today) {
    return (
      <ScreenHeader
        eyebrow={formatDate(date, { day: "numeric", month: "long", year: "numeric" })}
        title={formatDayLabel(date, { weekday: "long" })}
        actions={<Button size="sm" onClick={onBackToToday}>Back to today</Button>}
      />
    );
  }
  const hello = greeting(new Date().getHours());
  const actions = <><StreakChip days={streak} /><ProfileButton /></>;
  return name
    ? <ScreenHeader eyebrow={hello} title={name} actions={actions} />
    : <ScreenHeader eyebrow={formatDate(date, { weekday: "long", day: "numeric", month: "long" })} title={hello} actions={actions} />;
}
