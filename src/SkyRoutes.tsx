import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clock3,
  CloudSun,
  Coins,
  Map,
  Waves,
  Zap,
} from "lucide-react";
import { getSkyStatus, performSkyAction, type GameState } from "./sim";
import { statNames } from "./sim/model";
import { VoyageRecoveryLink } from "./VoyageRecoveryLink";
import "./grand-line.css";
import "./sky-routes.css";

type SkyAction = ReturnType<typeof getSkyStatus>["actions"][number];

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });
const formatRequirements = new Intl.ListFormat("fr");
const requirementsId = "sky-ascent-resources";

function SkyActionCard({
  action,
  onChoose,
  hasMissingResources,
  showBlockReason,
}: {
  action: SkyAction;
  onChoose: () => void;
  hasMissingResources: boolean;
  showBlockReason: boolean;
}) {
  const { id, label, description, cost, effects, blockReason } = action;
  const detailsId = `sky-action-${id}`;
  const outcomes = effects.filter(
    ({ stat }) => stat !== "energy" && stat !== "coins",
  );

  return (
    <div className="sky-action">
      <div id={detailsId} className="sky-action-details">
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
        {!blockReason && outcomes.length > 0 && (
          <p className="grand-line-values grand-line-effects">
            {outcomes.map(({ stat, min, max }) => (
              <span key={stat} data-loss={max < 0}>
                {min === max
                  ? formatDelta.format(max)
                  : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
                {statNames[stat]}
              </span>
            ))}
          </p>
        )}
        {showBlockReason && blockReason && (
          <p className="grand-line-reason">{blockReason}</p>
        )}
      </div>
      <button
        className="grand-line-button"
        type="button"
        disabled={blockReason !== null}
        aria-describedby={
          hasMissingResources ? `${detailsId} ${requirementsId}` : detailsId
        }
        onClick={onChoose}
      >
        {label}
      </button>
    </div>
  );
}

export function SkyRoutes({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { stage, actions, hoursUntilCurrent, surveyed } = getSkyStatus(state);
  const ascent = actions.find(({ id }) => id === "ascend");
  const missing = ascent?.missingResources;
  const requirements = [];
  if (missing?.coins) {
    requirements.push(
      `${missing.coins} pièce${missing.coins === 1 ? "" : "s"}`,
    );
  }
  if (missing?.energy) {
    requirements.push(
      `${missing.energy} point${missing.energy === 1 ? "" : "s"} d’énergie`,
    );
  }
  if (missing?.health) {
    requirements.push(
      `${missing.health} point${missing.health === 1 ? "" : "s"} de santé`,
    );
  }
  const [submitted, setSubmitted] = useState<{
    state: GameState;
    action: SkyAction["id"];
  } | null>(null);
  const departureRef = useRef<HTMLParagraphElement>(null);
  const returnRef = useRef<HTMLHeadingElement>(null);
  const arrivalRef = useRef<HTMLHeadingElement>(null);
  const surveyRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (submitted?.state !== state || state.pendingEvent) return;
    switch (submitted.action) {
      case "ascend":
        arrivalRef.current?.focus();
        break;
      case "survey":
        surveyRef.current?.focus();
        break;
      case "descend":
        returnRef.current?.focus();
        break;
      default:
        departureRef.current?.focus();
    }
  }, [submitted, state]);

  if (stage === "none") return null;

  function apply(action: SkyAction["id"]) {
    const next = performSkyAction(state, action);
    if (next === state) return;
    setSubmitted({ state: next, action });
    onChange(next);
  }

  return (
    <section
      className="grand-line-passage sky-routes"
      aria-labelledby="voyage-sky-title"
    >
      <h3 id="voyage-sky-title" tabIndex={-1}>
        <CloudSun size={20} aria-hidden="true" /> Routes célestes
      </h3>

      {stage === "prepare" && (
        <p>
          Le dossier de Jaya indique comment gagner Skypiea par le Knock-Up
          Stream. Préparez le navire avant de prendre le courant.
        </p>
      )}

      {stage === "ascent" && (
        <div className="sky-overview">
          <h4 ref={returnRef} tabIndex={-1}>
            <Waves size={17} aria-hidden="true" /> Départ de Jaya
          </h4>
          {surveyed && !state.grandLine?.waterSevenCharted && (
            <a className="grand-line-link" href="#voyage-water-seven-title">
              Relever le cap vers Water Seven{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          )}
          <p
            className="sky-departure"
            data-current-active={hoursUntilCurrent === 0}
            ref={departureRef}
            tabIndex={-1}
          >
            <strong>Navire prêt.</strong>{" "}
            {hoursUntilCurrent === 0
              ? "Courant actif."
              : `Prochain courant dans ${hoursUntilCurrent} h.`}
          </p>
          <p>Départs de 06 h à 11 h et de 18 h à 23 h, bornes incluses.</p>
          {ascent && requirements.length > 0 && (
            <>
              <p className="grand-line-reason" id={requirementsId}>
                Il manque {formatRequirements.format(requirements)} pour partir.
              </p>
              <VoyageRecoveryLink
                state={state}
                cost={ascent.cost}
                returnTo="voyage-sky-title"
                workLabel="Travailler au quai"
              />
            </>
          )}
        </div>
      )}

      {stage === "island" && (
        <div className="sky-overview">
          <h4 ref={arrivalRef} tabIndex={-1}>
            <Waves size={17} aria-hidden="true" /> Île des Anges
          </h4>
          <p>
            Vous abordez Skypiea par la mer de nuages. Le retour vers Jaya est
            possible à toute heure.
          </p>
        </div>
      )}

      {stage === "island" && surveyed && (
        <div className="sky-overview">
          <h4 ref={surveyRef} tabIndex={-1}>
            <Map size={17} aria-hidden="true" /> Relevé de la mer de nuages
          </h4>
          <p>
            {state.grandLine?.waterSevenCharted
              ? "Votre relevé indique le passage vers Jaya."
              : "De retour à Jaya, utilisez ce relevé pour ouvrir la route de Water Seven."}
          </p>
        </div>
      )}

      {actions.map((action) => (
        <SkyActionCard
          key={action.id}
          action={action}
          hasMissingResources={requirements.length > 0}
          showBlockReason={requirements.length === 0 || hoursUntilCurrent > 0}
          onChoose={() => apply(action.id)}
        />
      ))}
    </section>
  );
}
