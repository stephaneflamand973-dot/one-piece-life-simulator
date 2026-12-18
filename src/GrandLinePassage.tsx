import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clock3,
  Coins,
  Compass,
  Mountain,
  Zap,
} from "lucide-react";
import {
  chartLoguetown,
  crossReverseMountain,
  getGrandLineStatus,
} from "./sim";
import { statNames } from "./sim/model";
import type { ActionCost, ActivityForecastEffect, GameState } from "./sim";
import { VoyageRecoveryLink } from "./VoyageRecoveryLink";
import "./grand-line.css";

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });

function PassageCost({ hours, energy, coins }: ActionCost) {
  return (
    <p className="grand-line-values">
      <span>
        <Clock3 size={15} aria-hidden="true" /> {hours} h
      </span>
      {energy > 0 && (
        <span>
          <Zap size={15} aria-hidden="true" /> {energy} énergie
        </span>
      )}
      {coins > 0 && (
        <span>
          <Coins size={15} aria-hidden="true" /> {coins} pièces
        </span>
      )}
    </p>
  );
}

function PassageEffects({ effects }: { effects: ActivityForecastEffect[] }) {
  const visible = effects.filter(
    ({ stat }) => stat !== "energy" && stat !== "coins",
  );
  if (!visible.length) return null;

  return (
    <p className="grand-line-values grand-line-effects">
      {visible.map(({ stat, min, max }) => (
        <span key={stat} data-loss={max < 0}>
          {min === max
            ? formatDelta.format(max)
            : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
          {statNames[stat]}
        </span>
      ))}
    </p>
  );
}

export function GrandLinePassage({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { stage, chart, crossing, logPose } = getGrandLineStatus(state);
  const [confirming, setConfirming] = useState<GameState | null>(null);
  const [afterAction, setAfterAction] = useState<GameState | null>(null);
  const confirmOpen = confirming === state;
  const startRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const logPoseRef = useRef<HTMLHeadingElement>(null);
  const routeRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (confirmOpen) cancelRef.current?.focus();
  }, [confirmOpen]);

  useEffect(() => {
    if (afterAction !== state || state.pendingEvent) return;
    if (stage === "to-loguetown") routeRef.current?.focus();
    if (logPoseRef.current) logPoseRef.current.focus();
  }, [afterAction, stage, state]);

  function apply(next: GameState) {
    if (next === state) return;
    setConfirming(null);
    setAfterAction(next);
    onChange(next);
  }

  function cancel() {
    setConfirming(null);
    startRef.current?.focus();
  }

  return (
    <section
      className="grand-line-passage"
      aria-labelledby="voyage-grand-line-title"
    >
      <h3 id="voyage-grand-line-title" tabIndex={-1}>
        <Mountain size={19} aria-hidden="true" /> Reverse Mountain
      </h3>

      {stage === "chart" && chart && (
        <>
          <p>
            Relevez la route de Loguetown pour préparer l’entrée de Grand Line.
          </p>
          <div id="grand-line-chart-details">
            <PassageCost {...chart.cost} />
            {chart.blockReason && (
              <p className="grand-line-reason">{chart.blockReason}</p>
            )}
          </div>
          <button
            type="button"
            className="grand-line-button"
            disabled={chart.blockReason !== null}
            aria-describedby="grand-line-chart-details"
            onClick={() => apply(chartLoguetown(state))}
          >
            Relever la route de Loguetown
          </button>
        </>
      )}

      {stage === "to-loguetown" && (
        <>
          <p>
            Depuis Loguetown, les courants de Reverse Mountain mènent au Cap des
            Jumeaux.
          </p>
          <a
            className="grand-line-link"
            href="#voyage-island-loguetown"
            ref={routeRef}
          >
            Voir Loguetown sur la carte{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </>
      )}

      {stage === "cross" && crossing && (
        <>
          <p>Le passage vers le Cap des Jumeaux est un aller simple.</p>
          <div id="grand-line-crossing-details">
            <PassageCost {...crossing.cost} />
            <PassageEffects effects={crossing.effects} />
            {crossing.blockReason && (
              <p className="grand-line-reason">{crossing.blockReason}</p>
            )}
          </div>
          {crossing.blockReason && !state.contractBook?.active && (
            <VoyageRecoveryLink
              state={state}
              cost={crossing.cost}
              returnTo="voyage-grand-line-title"
              workLabel="Travailler au quai"
            />
          )}
          <button
            type="button"
            className="grand-line-button"
            disabled={crossing.blockReason !== null}
            aria-describedby="grand-line-crossing-details"
            aria-expanded={confirmOpen}
            onClick={() => setConfirming(state)}
            ref={startRef}
          >
            Franchir Reverse Mountain
          </button>
          {confirmOpen && (
            <div
              className="grand-line-confirmation"
              role="group"
              aria-labelledby="grand-line-confirmation-title"
              aria-describedby="grand-line-confirmation-details"
              onKeyDown={(event) => {
                if (event.key === "Escape") cancel();
              }}
            >
              <h4 id="grand-line-confirmation-title">Cap sur Grand Line</h4>
              <p id="grand-line-confirmation-details">
                Les escales d’East Blue seront inaccessibles après le départ.
              </p>
              <div className="grand-line-actions">
                <button
                  type="button"
                  className="grand-line-button"
                  onClick={cancel}
                  ref={cancelRef}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="grand-line-button grand-line-confirm"
                  onClick={() => apply(crossReverseMountain(state))}
                >
                  Confirmer le passage
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {logPose && (
        <>
          <h4
            className="grand-line-log-pose"
            id="voyage-log-pose-title"
            tabIndex={-1}
            ref={logPoseRef}
          >
            <Compass size={18} aria-hidden="true" /> Log Pose
          </h4>
          {stage === "calibrating" ? (
            <>
              <p>
                Encore <strong>{logPose.hoursRemaining} h</strong> de jeu avant
                Whisky Peak.
              </p>
              <a
                className="grand-line-link"
                href="#voyage-activity-control-rest?retour=voyage-log-pose-title"
              >
                Se reposer pendant le réglage{" "}
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </>
          ) : (
            <>
              <p>Log Pose réglé sur Whisky Peak.</p>
              {state.location === "whisky-peak" ? (
                <a className="grand-line-link" href="#voyage-island-twin-cape">
                  Voir le retour balisé au Cap des Jumeaux{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              ) : (
                <a
                  className="grand-line-link"
                  href="#voyage-island-whisky-peak"
                >
                  Voir Whisky Peak sur la carte{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
