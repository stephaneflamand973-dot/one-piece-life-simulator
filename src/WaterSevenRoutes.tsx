import { useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, Hammer, Sailboat, Shield } from "lucide-react";
import {
  getWaterSevenStatus,
  performWaterSevenAction,
  type GameState,
  type WaterSevenActionId,
} from "./sim";
import { Cost } from "./VoyageForecast";
import { VoyageRecoveryLink } from "./VoyageRecoveryLink";
import "./grand-line.css";
import "./water-seven-routes.css";

const headingId = "voyage-water-seven-title";
const sharedBlockId = "water-seven-block";
const refitLabels = {
  hull: "Coque renforcée",
  rigging: "Gréement optimisé",
};

export function WaterSevenRoutes({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { stage, actions, refit } = getWaterSevenStatus(state);
  const [submitted, setSubmitted] = useState<GameState | null>(null);
  const departureRef = useRef<HTMLAnchorElement>(null);
  const installedRef = useRef<HTMLHeadingElement>(null);
  const installed = actions.find(({ id }) => id === refit);
  const options = actions.filter(({ id }) => id !== refit);
  const firstBlock = options[0]?.blockReason;
  const sharedBlock =
    firstBlock && options.every(({ blockReason }) => blockReason === firstBlock)
      ? firstBlock
      : null;
  const recovery = options.find(({ needsRecovery }) => needsRecovery);

  useEffect(() => {
    if (submitted !== state || state.pendingEvent) return;
    const target =
      stage === "route" ? departureRef.current : installedRef.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }, [submitted, stage, state]);

  if (stage === "none") return null;

  function apply(action: WaterSevenActionId) {
    const next = performWaterSevenAction(state, action);
    if (next === state) return;
    setSubmitted(next);
    onChange(next);
  }

  return (
    <section
      className="grand-line-passage water-seven-routes"
      aria-labelledby={headingId}
    >
      <h3 id={headingId} tabIndex={-1}>
        {stage === "shipyard" ? (
          <>
            <Hammer size={19} aria-hidden="true" /> Chantier de Water Seven
          </>
        ) : (
          <>
            <Compass size={19} aria-hidden="true" /> Route de Water Seven
          </>
        )}
      </h3>

      {stage === "route" && (
        <>
          <p>Votre Log Pose indique le cap vers Water Seven depuis Jaya.</p>
          <a
            className="grand-line-link"
            href="#voyage-island-water-seven"
            ref={departureRef}
          >
            Voir Water Seven sur la carte{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </>
      )}

      {stage === "shipyard" && (
        <>
          {refit && installed ? (
            <>
              <div className="water-seven-installed">
                <p>Aménagement actif</p>
                <h4
                  ref={installedRef}
                  tabIndex={-1}
                  aria-describedby="water-seven-active-benefit"
                >
                  {refitLabels[refit]}
                </h4>
                <p id="water-seven-active-benefit">{installed.description}</p>
              </div>
              <p>Une nouvelle intervention remplace l’aménagement actuel.</p>
            </>
          ) : (
            <p>Choisissez un seul aménagement.</p>
          )}
        </>
      )}

      {sharedBlock && (
        <p id={sharedBlockId} className="grand-line-reason">
          {sharedBlock}
        </p>
      )}
      {recovery && (
        <VoyageRecoveryLink
          state={state}
          cost={recovery.cost}
          returnTo={headingId}
          workLabel="Travailler au quai"
        />
      )}

      {options.length > 0 && (
        <div className="water-seven-actions">
          {options.map(({ id, label, description, cost, blockReason }) => {
            const detailsId = `water-seven-action-${id}`;
            const Icon =
              id === "hull" ? Shield : id === "rigging" ? Sailboat : Compass;

            return (
              <div key={id} className="water-seven-action">
                <div id={detailsId} className="water-seven-details">
                  <p>{description}</p>
                  <Cost {...cost} />
                  {!sharedBlock && blockReason && (
                    <p className="grand-line-reason">{blockReason}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="grand-line-button"
                  disabled={blockReason !== null}
                  aria-describedby={
                    sharedBlock ? `${detailsId} ${sharedBlockId}` : detailsId
                  }
                  onClick={() => apply(id)}
                >
                  <Icon size={16} aria-hidden="true" /> {label}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {stage === "shipyard" && (
        <a className="grand-line-link" href="#voyage-island-jaya">
          Voir Jaya sur la carte <ArrowRight size={16} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
