import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock3, Coins, Flag, Target, Zap } from "lucide-react";
import {
  getDuelPreview,
  playDuelRound,
  startDuel,
  type ActionCost,
  type GameState,
} from "./sim";
import { statNames } from "./sim/model";
import "./training-duel.css";

type DuelAction = NonNullable<
  ReturnType<typeof getDuelPreview>["active"]
>["actions"][number];

const exchangeDescriptions = {
  point: "Vous marquez 1 point",
  tie: "Aucun point",
  rival: "Votre partenaire marque 1 point",
  withdraw: "Met fin au duel",
} as const;
const duelResultTitles = new Set([
  "Duel remporté",
  "Duel à égalité",
  "Duel perdu",
  "Retrait du duel",
]);
const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });

function DuelCost({
  hours,
  energy,
  coins,
  showZeroEnergy = false,
}: ActionCost & { showZeroEnergy?: boolean }) {
  return (
    <span className="training-duel-cost">
      <span>
        <Clock3 size={14} aria-hidden="true" />
        {hours} h
      </span>
      {(energy > 0 || showZeroEnergy) && (
        <span>
          <Zap size={14} aria-hidden="true" />
          {energy} énergie
        </span>
      )}
      {coins > 0 && (
        <span>
          <Coins size={14} aria-hidden="true" />
          {coins} pièces
        </span>
      )}
    </span>
  );
}

function ExchangeAction({
  action,
  onSelect,
}: {
  action: DuelAction;
  onSelect: () => void;
}) {
  const { id, label, cost, result, blockReason, effects, hakiSaving } = action;
  const actionId = `duel-action-${id}`;
  const outcomes = effects.filter(
    ({ stat }) => stat !== "energy" && stat !== "coins",
  );

  return (
    <button
      type="button"
      className="training-duel-exchange"
      data-exchange={result}
      disabled={blockReason !== null}
      aria-labelledby={`${actionId}-label`}
      aria-describedby={`${actionId}-details`}
      onClick={onSelect}
    >
      <strong id={`${actionId}-label`}>
        {result === "withdraw" && <Flag size={16} aria-hidden="true" />}
        {label}
      </strong>
      <span className="training-duel-details" id={`${actionId}-details`}>
        {!blockReason && (
          <span className="training-duel-exchange-result">
            {exchangeDescriptions[result]}
          </span>
        )}
        <DuelCost {...cost} showZeroEnergy={hakiSaving > 0} />
        {hakiSaving > 0 && (
          <span className="training-duel-haki">
            Haki · {hakiSaving} points d’énergie économisés
          </span>
        )}
        {!blockReason && outcomes.length > 0 && (
          <span className="training-duel-effects">
            {outcomes.map(({ stat, min, max }) => (
              <span key={stat} data-loss={max < 0}>
                {min === max
                  ? formatDelta.format(max)
                  : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
                {statNames[stat]}
              </span>
            ))}
          </span>
        )}
        {blockReason && (
          <span className="training-duel-reason">{blockReason}</span>
        )}
      </span>
    </button>
  );
}

export function TrainingDuel({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { partner, start, active } = getDuelPreview(state);
  const activeEvent = active ? state.pendingEvent : null;
  const actions = active?.actions ?? [];
  const exhausted =
    actions.length > 0 &&
    actions.every(
      ({ result, blockReason }) =>
        result === "withdraw" || blockReason !== null,
    );
  const orderedActions = exhausted
    ? [...actions].sort(
        (a, b) =>
          Number(a.result !== "withdraw") - Number(b.result !== "withdraw"),
      )
    : actions;
  const roundRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [submitted, setSubmitted] = useState<GameState | null>(null);
  const recentEntry = state.journal[0];
  const matchResult =
    !active && recentEntry && duelResultTitles.has(recentEntry.title)
      ? recentEntry
      : null;
  const followResult = Boolean(matchResult) && submitted === state;

  useEffect(() => {
    if (activeEvent) roundRef.current?.focus();
    else if (followResult) resultRef.current?.focus();
  }, [activeEvent, followResult]);

  function apply(next: GameState) {
    if (next === state) return;
    setSubmitted(next);
    onChange(next);
  }

  return (
    <section className="training-duel" aria-labelledby="voyage-duel-title">
      <h2 id="voyage-duel-title" tabIndex={-1}>
        <Target size={23} aria-hidden="true" />
        Duel d’entraînement
      </h2>
      {active ? (
        <>
          <div className="training-duel-scoreboard">
            <h3 ref={roundRef} tabIndex={-1} aria-describedby="duel-intention">
              Manche {active.round} sur 3
            </h3>
            <dl className="training-duel-score" aria-label="Score du duel">
              <div>
                <dt>Vous</dt>
                <dd>{active.playerScore}</dd>
              </div>
              <div>
                <dt>{partner}</dt>
                <dd>{active.rivalScore}</dd>
              </div>
            </dl>
            <p id="duel-intention">
              <span>Intention</span>
              <strong>{active.intention}</strong>
            </p>
          </div>
          <div className="training-duel-actions">
            {exhausted && (
              <p className="training-duel-reason training-duel-exhausted">
                Votre énergie est trop basse pour cette manche. Vous pouvez vous
                retirer.
              </p>
            )}
            {orderedActions.map((action) => (
              <ExchangeAction
                key={action.id}
                action={action}
                onSelect={() => apply(playDuelRound(state, action.id))}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          {matchResult && (
            <div
              className="training-duel-output"
              ref={resultRef}
              tabIndex={-1}
              aria-labelledby="duel-result-title"
              role="group"
            >
              <h3 id="duel-result-title">{matchResult.title}</h3>
              <p>{matchResult.text}</p>
            </div>
          )}
          <div className="training-duel-intro">
            <div>
              <p>
                Partenaire <strong>{partner}</strong>
              </p>
              <p>Un duel par jour. Trois manches sans perte de santé.</p>
              {state.grandLine && state.powers?.haki?.level !== 2 && (
                <a className="voyage-return-link" href="#powers-haki-title">
                  Entraîner son Haki <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
            </div>
            <button
              type="button"
              className="training-duel-start"
              disabled={start.blockReason !== null}
              aria-labelledby="duel-start-label"
              aria-describedby={`duel-start-cost${start.blockReason ? " duel-start-reason" : ""}`}
              onClick={() => apply(startDuel(state))}
            >
              <strong id="duel-start-label">Commencer le duel</strong>
              <span id="duel-start-cost">
                <DuelCost {...start.cost} />
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
          {start.blockReason && (
            <p className="training-duel-reason" id="duel-start-reason">
              {start.blockReason}
            </p>
          )}
        </>
      )}
    </section>
  );
}
