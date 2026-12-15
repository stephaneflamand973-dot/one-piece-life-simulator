import type { GameState } from "./sim";
import { portClock } from "./sim/turn";

export function remainingContractHours(
  { day, hour }: Pick<GameState, "day" | "hour">,
  deadline: number,
) {
  return Math.max(0, deadline - portClock(day, hour));
}

export function formatContractDuration(hours: number): string {
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  if (days === 0) return `${hours} h`;
  return rest === 0 ? `${days} j` : `${days} j ${rest} h`;
}
