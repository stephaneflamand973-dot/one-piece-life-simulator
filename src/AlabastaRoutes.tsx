import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clock3,
  Coins,
  Droplet,
  Map,
  Sun,
  Zap,
} from "lucide-react";
import { chartNanohana, getAlabastaStatus, prepareAlabastaRoute } from "./sim";
import type { GameState } from "./sim";
import { statNames } from "./sim/model";
import "./grand-line.css";
import "./alabasta-routes.css";

type AlabastaAction = ReturnType<typeof getAlabastaStatus>["actions"][number];

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });
const routeBenefits = {
  oases: {
    title: "Oasis ravitaillées",
    description: "La caravane économise 6 points d’énergie à chaque trajet.",
  },
  relays: {
    title: "Relais préparés",
    description:
      "La caravane gagne 2 heures de trajet avant l’ajustement du rythme.",
  },
};

function AlabastaActionCard({
  action,
  onChoose,
}: {
  action: AlabastaAction;
  onChoose: () => void;
}) {
  const { id, cost, effects, label, description, blockReason } = action;
  const benefits = effects.filter(
    ({ stat }) => stat !== "energy" && stat !== "coins",
  );
  const detailsId = `alabasta-action-${id}`;
  const routeBenefit = id === "chart" ? null : routeBenefits[id];
  const Icon = id === "oases" ? Droplet : Map;

  return (
    <div className="alabasta-action">
      <div id={detailsId} className="alabasta-action-details">
        {routeBenefit && (
          <p className="alabasta-benefit">
            <Icon size={16} aria-hidden="true" /> {routeBenefit.description}
          </p>
        )}
        <p>{description}</p>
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
        {!blockReason && benefits.length > 0 && (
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
      <button
        className="grand-line-button"
        type="button"
        disabled={blockReason !== null}
        aria-describedby={detailsId}
        onClick={onChoose}
      >
        {label}
      </button>
    </div>
  );
}

export function AlabastaRoutes({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { stage, actions } = getAlabastaStatus(state);
  const routeChoice = state.grandLine?.alabastaRoute;
  const routeBenefit = routeChoice ? routeBenefits[routeChoice] : null;
  const isReturn = state.location === "alubarna";
  const [submitted, setSubmitted] = useState<GameState | null>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (submitted === state && !state.pendingEvent) resultRef.current?.focus();
  }, [submitted, state]);

  if (stage === "none") return null;

  function apply(action: AlabastaAction["id"]) {
    const next =
      action === "chart"
        ? chartNanohana(state)
        : prepareAlabastaRoute(state, action);
    if (next === state) return;
    setSubmitted(next);
    onChange(next);
  }

  return (
    <section
      className="grand-line-passage alabasta-routes"
      aria-labelledby="voyage-alabasta-title"
    >
      <h3 id="voyage-alabasta-title" tabIndex={-1}>
        <Sun size={19} aria-hidden="true" /> Routes d’Alabasta
      </h3>

      {stage === "prepare" && (
        <p>
          Choisissez les préparatifs de la caravane. L’avantage choisi reste
          valable sur les deux trajets.
        </p>
      )}

      {actions.map((action) => (
        <AlabastaActionCard
          key={action.id}
          action={action}
          onChoose={() => apply(action.id)}
        />
      ))}

      {stage === "sail-nanohana" && (
        <>
          <p className="alabasta-route-status" ref={resultRef} tabIndex={-1}>
            <strong>Nanohana figure sur la carte.</strong> Le port est
            accessible depuis Drum.
          </p>
          <a className="grand-line-link" href="#voyage-island-nanohana">
            Voir Nanohana sur la carte{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </>
      )}

      {stage === "caravan" && routeBenefit && (
        <>
          <p className="alabasta-route-status" ref={resultRef} tabIndex={-1}>
            <strong>{routeBenefit.title}.</strong> {routeBenefit.description}
          </p>
          <p>
            La chaleur du désert affecte les départs de 06 h à 17 h incluses.
          </p>
          {isReturn && !state.grandLine?.jayaCharted && (
            <p>De retour à Nanohana, vous pourrez relever le cap vers Jaya.</p>
          )}
          <a
            className="grand-line-link"
            href={
              isReturn ? "#voyage-island-nanohana" : "#voyage-island-alubarna"
            }
          >
            {isReturn
              ? "Voir Nanohana sur la carte"
              : "Voir Alubarna sur la carte"}{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </>
      )}
    </section>
  );
}
