import { useEffect, useRef, useState } from "react";
import { Apple, ArrowRight, Eye, Moon, Shield, Sparkles } from "lucide-react";
import type { GameState } from "./sim";
import {
  fruitEncounters,
  fruitSeaPenalty,
  hakiDuelSaving,
} from "./sim/powerEffects";
import { eatFruit, getPowerPanel, trainHaki } from "./sim/powers";
import { Cost } from "./VoyageForecast";
import "./powers.css";

type FruitChoice = ReturnType<typeof getPowerPanel>["fruit"]["choices"][number];
const swimmingCost = `Vous ne pourrez plus nager. Secourir une chaloupe depuis le navire coûtera ${fruitSeaPenalty} points d’énergie de plus.`;
const hakiTechniques = [
  {
    name: "Haki de l’observation",
    effect: `En duel, la feinte coûte jusqu’à ${hakiDuelSaving} points d’énergie de moins.`,
    icon: Eye,
  },
  {
    name: "Haki de l’armement",
    effect: `En duel, la garde coûte jusqu’à ${hakiDuelSaving} points d’énergie de moins.`,
    icon: Shield,
  },
];

export function Powers({
  state,
  onChange,
  freightHours,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
  freightHours: number;
}) {
  const { fruit, haki } = getPowerPanel(state);
  const activeFruit = fruit.choices.find(({ id }) => id === fruit.active);
  const [selection, setSelection] = useState<{
    id: FruitChoice["id"];
    state: GameState;
    source: HTMLButtonElement;
  } | null>(null);
  const [result, setResult] = useState<{
    state: GameState;
    section: "fruit" | "haki";
  } | null>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const fruitRef = useRef<HTMLHeadingElement>(null);
  const hakiRef = useRef<HTMLHeadingElement>(null);
  const chosen = selection?.state === state ? selection : null;
  const hakiReason = haki.action.blockReason;
  const expiring = (hours: number) =>
    freightHours > 0 &&
    hours >= freightHours && (
      <p className="powers-warning">Cette action fera expirer le fret.</p>
    );

  useEffect(() => {
    if (!chosen) return;
    cancelRef.current?.focus({ preventScroll: true });
    confirmationRef.current?.scrollIntoView({ block: "start" });
  }, [chosen]);

  useEffect(() => {
    if (result?.state !== state) return;
    const heading =
      result.section === "fruit" ? fruitRef.current : hakiRef.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }, [result, state]);

  function apply(next: GameState, section: "fruit" | "haki") {
    if (next === state) return;
    setSelection(null);
    setResult({ state: next, section });
    onChange(next);
  }

  function cancel() {
    setSelection(null);
    chosen?.source.focus({ preventScroll: true });
    chosen?.source.scrollIntoView({ block: "nearest" });
  }

  const fruits = (
    <section
      className="powers-section powers-fruit"
      aria-labelledby="powers-fruit-title"
      key="fruit"
    >
      <h3 id="powers-fruit-title">
        <Apple size={19} aria-hidden="true" /> Fruits du Démon
      </h3>
      {activeFruit ? (
        <div className="powers-learned">
          <h4 ref={fruitRef} tabIndex={-1}>
            {activeFruit.name}
          </h4>
          <p>
            <strong>{activeFruit.family}</strong> · {activeFruit.effect}
          </p>
          <p>{fruitEncounters[activeFruit.id].hint}</p>
          <p className="powers-warning">{swimmingCost}</p>
          <a className="voyage-priority-link" href="#voyage-activities-title">
            Reprendre l’escale <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      ) : fruit.offer ? (
        <>
          <p>Un seul fruit par personnage. Le choix est définitif.</p>
          <p className="powers-warning">{swimmingCost}</p>
          <div className="powers-action-details" id="powers-fruit-cost">
            <Cost {...fruit.action.cost} showZeroEnergy />
            {expiring(fruit.action.cost.hours)}
            {fruit.action.blockReason && (
              <p className="powers-warning">{fruit.action.blockReason}</p>
            )}
          </div>
          <ul className="powers-fruit-options" role="list">
            {fruit.choices.map(({ id, name, family, effect }) => {
              const confirming = chosen?.id === id;
              return (
                <li key={id}>
                  <div className="powers-fruit-option">
                    <div
                      className="powers-action-details"
                      id={`powers-fruit-${id}`}
                    >
                      <span className="powers-family" data-family={family}>
                        {family}
                      </span>
                      <h4>{name}</h4>
                      <p>{effect}</p>
                    </div>
                    <button
                      type="button"
                      className="powers-button"
                      aria-label={`Choisir le ${name}`}
                      aria-describedby={`powers-fruit-${id} powers-fruit-cost`}
                      aria-expanded={confirming}
                      disabled={fruit.action.blockReason !== null}
                      onClick={(event) =>
                        setSelection({ id, state, source: event.currentTarget })
                      }
                    >
                      Choisir
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </div>
                  {confirming && (
                    <div
                      className="powers-confirmation"
                      role="group"
                      aria-labelledby="powers-confirm-title"
                      ref={confirmationRef}
                      onKeyDown={(event) => {
                        if (event.key !== "Escape") return;
                        event.preventDefault();
                        cancel();
                      }}
                    >
                      <h4 id="powers-confirm-title">Manger le {name} ?</h4>
                      <p id="powers-special">{fruitEncounters[id].hint}</p>
                      <p id="powers-confirm-warning" className="powers-warning">
                        Le choix est définitif. {swimmingCost}
                      </p>
                      <Cost {...fruit.action.cost} showZeroEnergy />
                      {expiring(fruit.action.cost.hours)}
                      <div className="powers-confirm-actions">
                        <button
                          type="button"
                          className="powers-button"
                          ref={cancelRef}
                          onClick={cancel}
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          className="powers-button powers-primary"
                          aria-describedby={`powers-fruit-${id} powers-special powers-fruit-cost powers-confirm-warning`}
                          disabled={fruit.action.blockReason !== null}
                          onClick={() => apply(eatFruit(state, id), "fruit")}
                        >
                          {fruit.action.label}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p>Les Fruits du Démon vous attendent à Water Seven, après Skypiea.</p>
      )}
    </section>
  );

  const techniques = (
    <section
      className="powers-section powers-haki"
      aria-labelledby="powers-haki-title"
      key="haki"
    >
      <h3 id="powers-haki-title" tabIndex={-1}>
        <Sparkles size={19} aria-hidden="true" /> Haki
      </h3>
      {hakiTechniques
        .slice(0, haki.level)
        .map(({ name, effect, icon: Icon }, index) => (
          <div className="powers-learned" key={name}>
            <h4
              ref={index + 1 === haki.level ? hakiRef : undefined}
              tabIndex={-1}
            >
              <Icon size={16} aria-hidden="true" /> {name}
            </h4>
            <p>{effect}</p>
          </div>
        ))}
      {haki.level < 2 && (
        <div className="powers-practice">
          <div className="powers-action-details" id="powers-haki-cost">
            <p>{hakiTechniques[haki.level].effect}</p>
            <Cost {...haki.action.cost} showZeroEnergy />
            {!hakiReason && expiring(haki.action.cost.hours)}
            {hakiReason && <p className="powers-warning">{hakiReason}</p>}
          </div>
          {haki.action.canRest && (
            <a
              className="voyage-priority-link"
              href="#voyage-activity-control-rest?retour=powers-haki-title"
            >
              <Moon size={16} aria-hidden="true" /> Se reposer
            </a>
          )}
          <button
            type="button"
            className="powers-button powers-primary"
            aria-describedby="powers-haki-cost"
            disabled={hakiReason !== null}
            onClick={() => apply(trainHaki(state), "haki")}
          >
            {haki.action.label}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {haki.level > 0 && (
        <a className="voyage-priority-link" href="#voyage-duel-title">
          Pratiquer en duel <ArrowRight size={16} aria-hidden="true" />
        </a>
      )}
    </section>
  );

  return (
    <section className="powers" aria-labelledby="voyage-powers-title">
      <header className="powers-heading">
        <h2 id="voyage-powers-title" tabIndex={-1}>
          Pouvoirs
        </h2>
        {fruit.offer && !activeFruit && (
          <a href="#powers-haki-title">
            Haki <ArrowRight size={16} aria-hidden="true" />
          </a>
        )}
      </header>
      {fruit.offer && !activeFruit
        ? [fruits, techniques]
        : [techniques, fruits]}
    </section>
  );
}
