import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Anchor,
  ArrowRight,
  Clock3,
  Coins,
  Compass,
  Flag,
  Map,
  ShieldAlert,
  Users,
  Zap,
} from "lucide-react";
import {
  foundPirateCrew,
  getPiratePanel,
  performPirateExpedition,
  recruitPirate,
  type ActionCost,
  type GameState,
} from "./sim";
import { statNames } from "./sim/model";
import "./pirate-career.css";

type PiratePanel = NonNullable<ReturnType<typeof getPiratePanel>>;
type Expedition = PiratePanel["expeditions"][number];

const numberFormat = new Intl.NumberFormat("fr-FR");
const percentFormat = new Intl.NumberFormat("fr-FR", { style: "percent" });
const deltaFormat = new Intl.NumberFormat("fr-FR", {
  signDisplay: "exceptZero",
});

function PirateCost({ hours, energy, coins }: ActionCost) {
  return (
    <span className="pirate-figures">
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

function validName(name: string) {
  return name.length >= 2 && name.length <= 32 && !/\p{Cc}/u.test(name);
}

function FoundCrew({
  found,
  onFound,
}: {
  found: PiratePanel["found"];
  onFound: (crewName: string, shipName: string) => void;
}) {
  const [crewName, setCrewName] = useState("Les Vigies de l’Aube");
  const [shipName, setShipName] = useState("Le Sillage");
  const [submitted, setSubmitted] = useState(false);
  const crewInput = useRef<HTMLInputElement>(null);
  const shipInput = useRef<HTMLInputElement>(null);
  const crewValid = validName(crewName.trim());
  const shipValid = validName(shipName.trim());
  const showError = submitted && (!crewValid || !shipValid);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (found.blockReason) return;
    setSubmitted(true);
    if (!crewValid) crewInput.current?.focus();
    else if (!shipValid) shipInput.current?.focus();
    else onFound(crewName, shipName);
  }

  return (
    <form className="pirate-card pirate-found" onSubmit={submit} noValidate>
      <h3>Fonder un équipage</h3>
      <p id="pirate-name-rules">
        Chaque nom peut contenir de 2 à 32 caractères.
      </p>
      <div className="pirate-name-fields">
        <label>
          Nom de l’équipage
          <input
            ref={crewInput}
            value={crewName}
            onChange={(event) => setCrewName(event.target.value)}
            maxLength={32}
            autoComplete="off"
            aria-describedby="pirate-name-rules"
            aria-invalid={submitted && !crewValid}
            required
          />
        </label>
        <label>
          Nom du navire
          <input
            ref={shipInput}
            value={shipName}
            onChange={(event) => setShipName(event.target.value)}
            maxLength={32}
            autoComplete="off"
            aria-describedby="pirate-name-rules"
            aria-invalid={submitted && !shipValid}
            required
          />
        </label>
      </div>
      {showError && (
        <p className="pirate-reason" role="alert">
          Saisissez des noms valides de 2 à 32 caractères.
        </p>
      )}
      <div className="pirate-action">
        <div id="pirate-found-details">
          <PirateCost {...found.cost} />
          {found.blockReason && (
            <p className="pirate-reason">{found.blockReason}</p>
          )}
        </div>
        <button
          type="submit"
          className="pirate-button pirate-primary"
          disabled={found.blockReason !== null}
          aria-describedby="pirate-found-details"
        >
          <Flag size={17} aria-hidden="true" /> Hisser le pavillon
        </button>
      </div>
    </form>
  );
}

function ExpeditionCard({
  expedition,
  onExpedition,
}: {
  expedition: Expedition;
  onExpedition: () => void;
}) {
  const { id, label, description, cost, effects, bountyGain, blockReason } =
    expedition;
  const Icon = id === "treasure" ? Map : Compass;
  const gains = effects.filter(({ max }) => max > 0);
  const detailsId = `pirate-expedition-${id}`;

  return (
    <li className="pirate-card pirate-expedition">
      <div id={detailsId} className="pirate-expedition-details">
        <p>{description}</p>
        <PirateCost {...cost} />
        {gains.length > 0 && (
          <ul
            className="pirate-figures pirate-gains"
            aria-label="Gains possibles"
          >
            {gains.map(({ stat, min, max }) => (
              <li key={stat}>
                {min === max
                  ? deltaFormat.format(max)
                  : `${deltaFormat.format(min)} à ${deltaFormat.format(max)}`}{" "}
                {statNames[stat]}
              </li>
            ))}
          </ul>
        )}
        {bountyGain > 0 && (
          <p className="pirate-bounty-gain">
            {deltaFormat.format(bountyGain)} berrys de prime
          </p>
        )}
        {blockReason && <p className="pirate-reason">{blockReason}</p>}
      </div>
      <button
        type="button"
        className="pirate-button"
        disabled={blockReason !== null}
        aria-describedby={detailsId}
        onClick={onExpedition}
      >
        <Icon size={16} aria-hidden="true" /> {label}
      </button>
    </li>
  );
}

export function PirateCareer({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const panel = getPiratePanel(state);
  const [notice, setNotice] = useState<GameState | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const result = notice === state ? state.journal[0] : null;

  useEffect(() => {
    if (!result) return;
    resultRef.current?.focus({ preventScroll: true });
    resultRef.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  function apply(next: GameState) {
    if (next === state) return;
    setNotice(next);
    onChange(next);
  }

  if (!panel) return null;
  const { crew, found, recruit, expeditions } = panel;
  const recruitOnBoard = crew?.members.some(
    ({ name }) => name === recruit?.name,
  );

  return (
    <section className="pirate-career" aria-labelledby="voyage-pirate-title">
      <header className="pirate-header">
        <h2 id="voyage-pirate-title" tabIndex={-1}>
          <Flag size={23} aria-hidden="true" /> Pavillon pirate
        </h2>
        {crew ? (
          <a className="voyage-priority-link" href="#pirate-expeditions-title">
            <Compass size={16} aria-hidden="true" /> Voir les expéditions
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        ) : (
          <p>
            Nommez votre équipage et votre navire pour entreprendre vos
            premières expéditions dans East Blue.
          </p>
        )}
      </header>

      {result && (
        <section
          className="pirate-result"
          ref={resultRef}
          tabIndex={-1}
          aria-labelledby="pirate-result-title"
          aria-describedby="pirate-result-text"
        >
          <h3 id="pirate-result-title">{result.title}</h3>
          <p id="pirate-result-text">{result.text}</p>
        </section>
      )}

      {crew ? (
        <>
          <div className="pirate-banner">
            <div className="pirate-identity">
              <h3>{crew.crewName}</h3>
              <p>
                <Anchor size={15} aria-hidden="true" /> {crew.shipName}
              </p>
            </div>
            <dl className="pirate-stats" aria-label="Statistiques du pavillon">
              <div>
                <dt>Prime de la Marine</dt>
                <dd>{numberFormat.format(crew.bounty)} berrys</dd>
              </div>
              <div>
                <dt>Expéditions menées</dt>
                <dd>{numberFormat.format(crew.expeditions)}</dd>
              </div>
            </dl>
            {crew.patrolChance > 0 && (
              <p className="pirate-patrol">
                <ShieldAlert size={18} aria-hidden="true" />
                <span>
                  Patrouille de la Marine ·{" "}
                  {percentFormat.format(crew.patrolChance)} à chaque traversée.
                </span>
              </p>
            )}
          </div>

          <section
            className="pirate-card pirate-roster"
            aria-labelledby="pirate-roster-title"
          >
            <h3 id="pirate-roster-title">
              <Users size={18} aria-hidden="true" /> Équipage
            </h3>
            <p>Les recrues renforcent les gains de vos expéditions.</p>
            {crew.members.length > 0 ? (
              <ul aria-label="Membres de l’équipage" className="pirate-members">
                {crew.members.map(({ name, role }) => (
                  <li key={name}>
                    <strong>{name}</strong> <span>{role}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Vous naviguez en solitaire.</p>
            )}
            {recruit && !recruitOnBoard && (
              <div className="pirate-action pirate-recruit">
                <div id="pirate-recruit-details">
                  <p>{recruit.role}</p>
                  <PirateCost {...recruit.cost} />
                  {recruit.blockReason && (
                    <p className="pirate-reason">{recruit.blockReason}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="pirate-button"
                  disabled={recruit.blockReason !== null}
                  aria-describedby="pirate-recruit-details"
                  onClick={() => apply(recruitPirate(state))}
                >
                  Recruter {recruit.name}
                </button>
              </div>
            )}
          </section>

          <section
            className="pirate-expeditions"
            aria-labelledby="pirate-expeditions-title"
          >
            <h3 id="pirate-expeditions-title" tabIndex={-1}>
              <Compass size={18} aria-hidden="true" /> Expéditions
            </h3>
            <p>Le même équipage peut mener une expédition par jour de jeu.</p>
            <ul className="pirate-expedition-list" role="list">
              {expeditions.map((expedition) => (
                <ExpeditionCard
                  key={expedition.id}
                  expedition={expedition}
                  onExpedition={() =>
                    apply(performPirateExpedition(state, expedition.id))
                  }
                />
              ))}
            </ul>
          </section>
        </>
      ) : (
        <FoundCrew
          found={found}
          onFound={(crewName, shipName) =>
            apply(foundPirateCrew(state, crewName, shipName))
          }
        />
      )}
    </section>
  );
}
