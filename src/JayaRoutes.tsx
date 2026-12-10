import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock3,
  Coins,
  Compass,
  Zap,
} from "lucide-react";
import { chartJaya, getJayaStatus, studyJaya, type GameState } from "./sim";
import { statNames } from "./sim/model";
import "./grand-line.css";
import "./jaya-routes.css";

type JayaAction = ReturnType<typeof getJayaStatus>["actions"][number];

const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });
const clueLabels = {
  currents: { open: "Courants à observer", acquired: "Courants relevés" },
  witnesses: {
    open: "Témoignages à recueillir",
    acquired: "Témoignages recoupés",
  },
} as const;

function JayaActionCard({
  action,
  onChoose,
}: {
  action: JayaAction;
  onChoose: () => void;
}) {
  const { id, label, description, cost, effects, blockReason } = action;
  const detailsId = `jaya-action-${id}`;
  const benefits = effects.filter(
    ({ stat }) => stat !== "energy" && stat !== "coins",
  );

  return (
    <div className="jaya-action">
      <div id={detailsId} className="jaya-action-details">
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

function JayaClue({
  name,
  acquired,
}: {
  name: keyof typeof clueLabels;
  acquired: boolean;
}) {
  const Icon = acquired ? CheckCircle2 : Circle;
  return (
    <li data-acquired={acquired}>
      <Icon size={16} aria-hidden="true" />
      {clueLabels[name][acquired ? "acquired" : "open"]}
    </li>
  );
}

export function JayaRoutes({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { stage, actions, clues } = getJayaStatus(state);
  const [submitted, setSubmitted] = useState<GameState | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (submitted === state && !state.pendingEvent) resultRef.current?.focus();
  }, [submitted, state]);

  if (stage === "none") return null;

  function apply(action: JayaAction["id"]) {
    const next =
      action === "chart" ? chartJaya(state) : studyJaya(state, action);
    if (next === state) return;
    setSubmitted(next);
    onChange(next);
  }

  return (
    <section
      className="grand-line-passage jaya-routes"
      aria-labelledby="voyage-jaya-title"
    >
      <h3 id="voyage-jaya-title" tabIndex={-1}>
        <Compass size={19} aria-hidden="true" /> Routes de Jaya
      </h3>

      {stage === "sail" && (
        <>
          <p>
            <strong>Jaya figure sur la carte.</strong> Le port est accessible
            depuis Nanohana.
          </p>
          <a
            className="grand-line-link"
            href="#voyage-island-jaya"
            ref={(link) => {
              resultRef.current = link;
            }}
          >
            Voir Jaya sur la carte <ArrowRight size={16} aria-hidden="true" />
          </a>
        </>
      )}

      {stage === "investigate" && (
        <p>
          Étudiez le courant et recoupez les récits du port pour préparer la
          route du ciel.
        </p>
      )}

      {(stage === "investigate" || stage === "complete") && (
        <ul
          className="jaya-clues"
          role="list"
          aria-label="Indices de Jaya"
          ref={
            stage === "investigate"
              ? (list) => {
                  resultRef.current = list;
                }
              : undefined
          }
          tabIndex={stage === "investigate" ? -1 : undefined}
        >
          <JayaClue name="currents" acquired={clues.currents} />
          <JayaClue name="witnesses" acquired={clues.witnesses} />
        </ul>
      )}

      {actions.map((action) => (
        <JayaActionCard
          key={action.id}
          action={action}
          onChoose={() => apply(action.id)}
        />
      ))}

      {stage === "complete" && (
        <div className="jaya-report">
          <h4
            ref={(heading) => {
              resultRef.current = heading;
            }}
            tabIndex={-1}
          >
            <BookOpen size={17} aria-hidden="true" /> Dossier complet
          </h4>
          <p>
            Les témoignages et vos relevés situent le Knock-Up Stream au large
            de Jaya. Cette colonne d’eau peut soulever un navire vers la mer du
            ciel.
          </p>
          <a className="grand-line-link" href="#voyage-sky-title">
            Voir les préparatifs du passage{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}
