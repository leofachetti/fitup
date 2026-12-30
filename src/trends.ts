import {
  effective,
  fields,
  sum,
  type Values,
  type Goal,
  type Entry,
} from "./domain";
import { delta, type Assessment, type Key } from "./measures";

export function recovery(
  k: Key,
  current: Assessment,
  start?: Assessment,
  target?: Assessment,
) {
  if (
    !start ||
    !target ||
    current.day < start.day ||
    current[k] == null ||
    start[k] == null ||
    target[k] == null
  )
    return;
  const span = delta(target[k], start[k]);
  if (span === 0) return;
  const change = delta(current[k], start[k]);
  return change === 0 ? 0 : (change / span) * 100;
}

export type Period = "week" | "month";
export function summary(
  date: string,
  today: string,
  period: Period,
  entries: Entry[],
  goals: Goal[],
  targets: Record<string, Values>,
) {
  const cursor = new Date(date + "T00:00:00Z");
  if (period === "week")
    cursor.setUTCDate(cursor.getUTCDate() - ((cursor.getUTCDay() + 6) % 7));
  else cursor.setUTCDate(1);
  const zero = (): Values => ({ kcal: 0, carbo: 0, gordura: 0, proteina: 0 });
  const consumption = zero(),
    target = zero(),
    covered = zero();
  const days = [];
  for (let i = 0; i < (period === "week" ? 7 : 31); i++) {
    const day = cursor.toISOString().slice(0, 10);
    if (
      day > today ||
      (period === "month" && day.slice(0, 7) !== date.slice(0, 7))
    )
      break;
    const goal = targets[day] ?? effective(goals, day),
      values = sum(entries, day);
    const logged = entries.some((e) => e.date === day);
    days.push({ day, goal, values, logged });
    for (const f of fields) {
      consumption[f] += values[f];
      if (goal) {
        target[f] += goal[f];
        covered[f] += values[f];
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return { days, consumption, target, covered };
}
