import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock3, Coins, Compass, Zap } from "lucide-react";
import { acquireDrumPose, chartLittleGarden, getParadiseStatus } from "./sim";
import type { GameState } from "./sim";
import { statNames } from "./sim/model";
import "./grand-line.css";
import "./paradise-routes.css";

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });

type ParadiseStatus = ReturnType<typeof getParadiseStatus>;
type ParadiseAction = NonNullable<ParadiseStatus["action"]>;

const nextLinks: Partial<
  Record<ParadiseStatus["stage"], { href: string; label: string }>
> = {
  tracking: { href: "#voyage-activities-title", label: "Voir les activités" },
  "sail-little-garden": {
    href: "#voyage-island-little-garden",
    label: "Voir Little Garden sur la carte",
  },
  "sail-drum": {
    href: "#voyage-island-drum-island",
    label: "Voir l’île de Drum sur la carte",
  },
  drum: {
    href: "#voyage-island-little-garden",
    label: "Voir le retour vers Little Garden",
  },
};

function ActionDetails({ action }: { action: ParadiseAction }) {
  const { cost, effects, blockReason } = action;
  const benefits = effects.filter(
    ({ stat }) => stat !== "energy" && stat !== "coins",
  );

  return (
    <div id="paradise-route-action-details">
      <p className="grand-line-values">
        <span>
          <Clock3 size={15} aria-hidden="true" /> {cost.hours} h
        </span>
        {cost.energy > 0 && (
          <span>
            <Zap size={15} aria-hidden="true" /> {cost.energy} énergie
          </span>
        )}
        {cost.coins > 0 && (
          <span>
            <Coins size={15} aria-hidden="true" /> {cost.coins} pièces
          </span>
        )}
      </p>
      {benefits.length > 0 && (
        <p className="grand-line-values grand-line-effects">
          {benefits.map(({ stat, min, max }) => (
            <span key={stat} data-loss={max < 0}>
              {min === max
                ? formatDelta.format(max)
                : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
              {statNames[stat]}
            </span>
          ))}
        </p>
      )}
      {blockReason && <p className="grand-line-reason">{blockReason}</p>}
    </div>
  );
}

export function ParadiseRoutes({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { stage, action, hoursRemaining } = getParadiseStatus(state);
  const nextLink = nextLinks[stage];
  const [submitted, setSubmitted] = useState<GameState | null>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (submitted === state && !state.pendingEvent) resultRef.current?.focus();
  }, [submitted, state]);

  if (stage === "none") return null;

  function applyRouteAction() {
    const next =
      stage === "chart" ? chartLittleGarden(state) : acquireDrumPose(state);
    if (next === state) return;
    setSubmitted(next);
    onChange(next);
  }

  return (
    <section
      className="grand-line-passage paradise-routes"
      aria-labelledby="voyage-paradise-title"
    >
      <h3 id="voyage-paradise-title" tabIndex={-1}>
        <Compass size={19} aria-hidden="true" /> Routes du Paradis
      </h3>

      {stage === "chart" && (
        <p>
          À Whisky Peak, un nouveau relevé du Log Pose ouvre la route de Little
          Garden après huit heures de jeu.
        </p>
      )}
      {stage === "tracking" && (
        <p className="paradise-route-status" ref={resultRef} tabIndex={-1}>
          Le Log Pose de Whisky Peak se règle. Encore{" "}
          <strong>{hoursRemaining} h</strong> de jeu avant Little Garden.
        </p>
      )}
      {stage === "sail-little-garden" && (
        <p className="paradise-route-status">
          Log Pose réglé sur Little Garden.
        </p>
      )}
      {stage === "expedition" && (
        <p>
          Des navigateurs de passage cherchent de l’aide pour remettre leur
          embarcation à flot. Ils proposent l’Eternal Pose de Drum en échange.
        </p>
      )}
      {stage === "sail-drum" && (
        <p className="paradise-route-status" ref={resultRef} tabIndex={-1}>
          <strong>Eternal Pose obtenu.</strong> Il indique l’île de Drum.
        </p>
      )}
      {stage === "drum" && (
        <p>
          Le froid coûte 4 points d’énergie supplémentaires par exploration. Le
          port de Little Garden reste accessible.
        </p>
      )}

      {action && (
        <>
          <ActionDetails action={action} />
          <button
            type="button"
            className="grand-line-button"
            disabled={action.blockReason !== null}
            aria-describedby="paradise-route-action-details"
            onClick={applyRouteAction}
          >
            {action.label}
          </button>
        </>
      )}

      {nextLink && (
        <a className="grand-line-link" href={nextLink.href}>
          {nextLink.label} <ArrowRight size={16} aria-hidden="true" />
        </a>
      )}
      {stage === "drum" && (
        <a className="grand-line-link" href="#port-contacts-title">
          Voir les contacts du port <ArrowRight size={16} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
