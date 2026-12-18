import { Clock3, Coins, Zap } from "lucide-react";
import type { getActivityForecast } from "./sim";
import { statNames } from "./sim/model";

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });
const formatPercent = new Intl.NumberFormat("fr", { style: "percent" });
const statLabels = { ...statNames, skill: "compétence" };

export function Cost({
  hours,
  energy,
  coins,
  showZeroEnergy = false,
}: {
  hours: number;
  energy: number;
  coins: number;
  showZeroEnergy?: boolean;
}) {
  return (
    <span className="voyage-cost">
      <span>
        <Clock3 size={13} aria-hidden="true" />
        {hours} h
      </span>
      {(energy > 0 || showZeroEnergy) && (
        <span>
          <Zap size={13} aria-hidden="true" />
          {energy} énergie
        </span>
      )}
      {coins > 0 && (
        <span>
          <Coins size={13} aria-hidden="true" />
          {coins} pièces
        </span>
      )}
    </span>
  );
}

export function ActivityForecast({
  effects,
  eventChance,
}: ReturnType<typeof getActivityForecast>) {
  const relevant = effects.filter(
    ({ stat, max }) =>
      max > 0 || (stat !== "energy" && stat !== "coins" && max < 0),
  );
  if (relevant.length === 0 && eventChance === 0) return null;

  return (
    <span className="voyage-forecast">
      <ForecastEffects effects={relevant} />
      {eventChance > 0 && (
        <span className="voyage-event-chance">
          {eventChance === 1
            ? "Événement garanti"
            : `${formatPercent.format(eventChance)} de chance d’événement`}
        </span>
      )}
    </span>
  );
}

export function ForecastEffects({
  effects,
}: Pick<ReturnType<typeof getActivityForecast>, "effects">) {
  return (
    <>
      {effects.map(({ stat, min, max }) => {
        let amount = formatDelta.format(max);
        if (min !== max) {
          amount =
            min === 0
              ? `jusqu’à ${amount}`
              : `${formatDelta.format(min)} à ${amount}`;
        }
        return (
          <span key={stat} className={max > 0 ? "voyage-gain" : "voyage-loss"}>
            {amount} {statLabels[stat]}
          </span>
        );
      })}
    </>
  );
}
