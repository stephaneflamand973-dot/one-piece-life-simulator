import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Clock3,
  Coins,
  Droplet,
  Gem,
  LockKeyhole,
  Sparkles,
  Wind,
  Zap,
} from "lucide-react";
import {
  attuneGift,
  getGiftPanel,
  invokeGift,
  type ActionCost,
  type GameState,
} from "./sim";
import { statNames } from "./sim/model";
import "./dawn-gifts.css";

const giftIcons = { winds: Wind, spring: Droplet, echo: Gem } as const;
const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });

function GiftCost({ hours, energy, coins }: ActionCost) {
  return (
    <span className="dawn-gifts-figures">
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
    </span>
  );
}

type Invocation = NonNullable<ReturnType<typeof getGiftPanel>["invoke"]>;

function InvokeGift({
  invocation,
  onInvoke,
}: {
  invocation: Invocation;
  onInvoke: (button: HTMLButtonElement) => void;
}) {
  const { label, cost, effects, blockReason } = invocation;
  const benefits = effects.filter(({ max }) => max > 0);

  return (
    <div className="dawn-gifts-invocation">
      <div id="dawn-gifts-invoke-details">
        <GiftCost {...cost} />
        {!blockReason && benefits.length > 0 && (
          <p className="dawn-gifts-figures dawn-gifts-benefits">
            {benefits.map(({ stat, min, max }) => (
              <span key={stat}>
                {min === max
                  ? formatDelta.format(max)
                  : `${formatDelta.format(min)} à ${formatDelta.format(max)}`}{" "}
                {statNames[stat]}
              </span>
            ))}
          </p>
        )}
        {blockReason && <p className="dawn-gifts-reason">{blockReason}</p>}
      </div>
      <button
        type="button"
        className="dawn-gifts-button dawn-gifts-primary"
        aria-describedby="dawn-gifts-invoke-details"
        disabled={blockReason !== null}
        onClick={(event) => onInvoke(event.currentTarget)}
      >
        <Sparkles size={16} aria-hidden="true" />
        {label}
      </button>
    </div>
  );
}

export function DawnGifts({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const panel = getGiftPanel(state);
  const active = panel.choices.find(({ id }) => id === panel.selected);
  const [notice, setNotice] = useState<{
    state: GameState;
    source: HTMLButtonElement;
    hadFocus: boolean;
  } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const result = notice?.state === state ? notice : null;

  useEffect(() => {
    if (!result) return;
    if (result.hadFocus && result.source.disabled) {
      resultRef.current?.focus({ preventScroll: true });
    }
    resultRef.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  function apply(next: GameState, source: HTMLButtonElement) {
    if (next === state) return;
    setNotice({
      state: next,
      source,
      hadFocus: document.activeElement === source,
    });
    onChange(next);
  }

  const recentEntry = result ? state.journal[0] : undefined;

  return (
    <section className="dawn-gifts" aria-labelledby="voyage-gifts-title">
      <header className="dawn-gifts-heading">
        <h2 id="voyage-gifts-title" tabIndex={-1}>
          <Sparkles size={23} aria-hidden="true" /> Dons de l’Aube
        </h2>
        {panel.unlocked ? (
          <p>
            Un choix et une utilisation par jour de jeu, tous dons confondus.
          </p>
        ) : (
          <div className="dawn-gifts-discovery" id="dawn-gifts-unlock">
            <p>
              <LockKeyhole size={15} aria-hidden="true" />
              Faites escale sur une autre île pour accéder aux dons.
            </p>
            <progress
              value={panel.discovered}
              max={panel.requiredDiscoveries}
              aria-hidden="true"
            />
            <span>
              {panel.discovered} / {panel.requiredDiscoveries} îles découvertes
            </span>
          </div>
        )}
      </header>

      {recentEntry && (
        <div
          className="dawn-gifts-result"
          role="group"
          ref={resultRef}
          tabIndex={-1}
          aria-labelledby="dawn-gifts-result-title"
          aria-describedby="dawn-gifts-result-text"
        >
          <h3 id="dawn-gifts-result-title">{recentEntry.title}</h3>
          <p id="dawn-gifts-result-text">{recentEntry.text}</p>
        </div>
      )}

      {active && (
        <div className="dawn-gifts-current">
          <div className="dawn-gifts-current-header">
            <h3>Votre don</h3>
            <span className="dawn-gifts-chip" data-used={panel.usedToday}>
              {panel.usedToday
                ? "Don utilisé aujourd’hui"
                : "Don disponible aujourd’hui"}
            </span>
          </div>
          <strong>{active.label}</strong>
          {panel.invoke && (
            <InvokeGift
              invocation={panel.invoke}
              onInvoke={(button) => apply(invokeGift(state), button)}
            />
          )}
          {active.id === "winds" && (
            <>
              {panel.readyForTravel && (
                <p>Le don s’appliquera à votre prochain départ.</p>
              )}
              <a className="dawn-gifts-chart" href="#voyage-chart-title">
                Voir la carte <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </>
          )}
        </div>
      )}

      {panel.unlocked && (
        <div className="dawn-gifts-selection" id="dawn-gifts-choice-details">
          <p>
            Choisir ou changer de don <GiftCost {...panel.attune.cost} />
          </p>
          {panel.attune.blockReason && (
            <p className="dawn-gifts-reason">{panel.attune.blockReason}</p>
          )}
        </div>
      )}

      <ul className="dawn-gifts-options" aria-label="Choix de dons" role="list">
        {panel.choices.map(({ id, label, description }) => {
          const Icon = giftIcons[id];
          const selected = id === panel.selected;
          return (
            <li key={id} data-gift={id} data-selected={selected}>
              <div className="dawn-gifts-option-title">
                <span className="dawn-gifts-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3>{label}</h3>
                {selected && (
                  <span className="dawn-gifts-chip">Don choisi</span>
                )}
              </div>
              <p id={`dawn-gift-description-${id}`}>{description}</p>
              <button
                type="button"
                className="dawn-gifts-button"
                aria-label={`Choisir ${label}`}
                aria-describedby={`dawn-gift-description-${id} ${panel.unlocked ? "dawn-gifts-choice-details" : "dawn-gifts-unlock"}`}
                disabled={
                  !panel.unlocked ||
                  selected ||
                  panel.attune.blockReason !== null
                }
                onClick={(event) =>
                  apply(attuneGift(state, id), event.currentTarget)
                }
              >
                Choisir
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
