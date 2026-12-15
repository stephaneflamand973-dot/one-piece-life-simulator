import { BriefcaseBusiness, Moon } from "lucide-react";
import { activityBlockReason, type ActionCost, type GameState } from "./sim";

export function VoyageRecoveryLink({
  state,
  cost,
  returnTo,
  workLabel = "Travailler",
}: {
  state: GameState;
  cost: ActionCost;
  returnTo?: string;
  workLabel?: string;
}) {
  if (state.pendingEvent) return null;

  const work =
    state.stats.coins < cost.coins &&
    state.stats.energy >= cost.energy &&
    activityBlockReason(state, "work") === null;
  const Icon = work ? BriefcaseBusiness : Moon;
  const activityTarget = `#voyage-activity-control-${work ? "work" : "rest"}`;
  return (
    <a
      className="voyage-priority-link"
      href={
        returnTo
          ? `${activityTarget}?retour=${encodeURIComponent(returnTo)}`
          : activityTarget
      }
    >
      <Icon size={16} aria-hidden="true" />
      {work ? workLabel : "Se reposer"}
    </a>
  );
}
