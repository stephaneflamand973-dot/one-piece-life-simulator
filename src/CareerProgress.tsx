import { useEffect, useRef, useState } from "react";
import { Award, Clock3, Coins, LockKeyhole, Sparkles, Zap } from "lucide-react";
import {
  getCareerBlockReason,
  getCareerProgress,
  practiceSpecialty,
  type GameState,
} from "./sim";
import { statNames } from "./sim/model";
import "./career-progress.css";

type CareerNotice = {
  state: GameState;
  entry: GameState["journal"][number];
  hadFocus: boolean;
};

const formatNumber = new Intl.NumberFormat("fr");
const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });

export function CareerProgress({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const { name, points, rank, next, practice, specialty } =
    getCareerProgress(state);
  const reason = getCareerBlockReason(state);
  const { hours, energy, coins } = specialty.cost;
  const outcomes = specialty.effects.filter(
    ({ stat, min, max }) =>
      !(
        (stat === "energy" || stat === "coins") &&
        min === max &&
        min === -specialty.cost[stat]
      ),
  );
  const [notice, setNotice] = useState<CareerNotice | null>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const result = notice?.state === state ? notice : null;

  useEffect(() => {
    if (!result) return;
    if (result.hadFocus && actionRef.current?.disabled) {
      statusRef.current?.focus({ preventScroll: true });
    }
    statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  function handleSpecialty() {
    const updated = practiceSpecialty(state);
    if (updated === state) return;
    setNotice({
      state: updated,
      entry: updated.journal[0],
      hadFocus: document.activeElement === actionRef.current,
    });
    onChange(updated);
  }

  return (
    <section className="career-progress" aria-labelledby="voyage-career-title">
      <header className="career-heading">
        <h2 id="voyage-career-title" tabIndex={-1}>
          <Award size={23} aria-hidden="true" />
          Progression de carrière
        </h2>
        <p>{name}</p>
      </header>

      <div className="career-overview">
        <dl className="career-ranks">
          <div>
            <dt>Rang</dt>
            <dd>{rank}</dd>
          </div>
          <div>
            <dt>Points de carrière</dt>
            <dd>{formatNumber.format(points)}</dd>
          </div>
          {next && (
            <div>
              <dt>Prochain rang</dt>
              <dd>
                {next.rank} · {formatNumber.format(next.points)} pts
              </dd>
            </div>
          )}
        </dl>
        {next ? (
          <progress
            className="career-meter"
            value={points}
            max={next.points}
            aria-label={`Progression vers le rang ${next.rank}`}
          />
        ) : (
          <span className="career-max">Rang maximal atteint</span>
        )}
        <p className="career-practice">
          <strong>Pratique reconnue</strong>
          <span>{practice}</span>
        </p>
      </div>

      <section
        className="career-specialty"
        aria-labelledby="career-specialty-title"
      >
        <div className="career-specialty-heading">
          <Sparkles size={18} aria-hidden="true" />
          <h3 id="career-specialty-title">{specialty.name}</h3>
          {!specialty.unlocked && (
            <span className="career-lock">
              <LockKeyhole size={13} aria-hidden="true" /> Spécialité
              verrouillée
            </span>
          )}
        </div>
        <p className="career-description">{specialty.description}</p>

        <dl className="career-forecast">
          <div id="career-cost">
            <dt>Coût</dt>
            <dd>
              <span>
                <Clock3 size={14} aria-hidden="true" />
                {hours} h
              </span>
              {energy > 0 && (
                <span>
                  <Zap size={14} aria-hidden="true" />
                  {energy} énergie
                </span>
              )}
              {coins > 0 && (
                <span>
                  <Coins size={14} aria-hidden="true" />
                  {formatNumber.format(coins)} pièces
                </span>
              )}
            </dd>
          </div>
          {outcomes.length > 0 && (
            <div id="career-effects">
              <dt>Effets prévus</dt>
              <dd>
                {outcomes.map(({ stat, min, max }) => (
                  <span
                    key={stat}
                    className={min >= 0 ? "career-gain" : "career-loss"}
                  >
                    {min === max
                      ? formatDelta.format(max)
                      : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
                    {statNames[stat]}
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>

        <button
          type="button"
          className="career-action"
          disabled={reason !== null}
          aria-describedby={`career-cost${outcomes.length ? " career-effects" : ""}${reason ? " career-blocker" : ""}`}
          onClick={handleSpecialty}
          ref={actionRef}
        >
          <Sparkles size={16} aria-hidden="true" />
          {specialty.name}
        </button>
        {reason && (
          <p className="career-reason" id="career-blocker">
            {reason}
          </p>
        )}
        <div
          className="career-output"
          role="status"
          aria-label="Suivi de carrière"
          aria-atomic="true"
          tabIndex={-1}
          ref={statusRef}
        >
          {result && (
            <>
              <strong>{result.entry.title}</strong>
              <p>{result.entry.text}</p>
            </>
          )}
        </div>
      </section>
    </section>
  );
}
