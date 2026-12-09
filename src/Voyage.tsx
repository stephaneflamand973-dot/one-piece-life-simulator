import { useEffect, useRef, useState } from "react";
import { AlabastaRoutes } from "./AlabastaRoutes";
import { CareerProgress } from "./CareerProgress";
import { DawnGifts } from "./DawnGifts";
import { GrandLinePassage } from "./GrandLinePassage";
import { JayaRoutes } from "./JayaRoutes";
import { OnePieceAtlas } from "./OnePieceAtlas";
import { ParadiseRoutes } from "./ParadiseRoutes";
import { PirateCareer } from "./PirateCareer";
import { PortContacts } from "./PortContacts";
import { PortContracts } from "./PortContracts";
import { PortMarket } from "./PortMarket";
import { TrainingDuel } from "./TrainingDuel";
import {
  Anchor,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ChevronDown,
  Clock3,
  Coins,
  Flag,
  GraduationCap,
  Compass,
  Flame,
  HeartPulse,
  MapPin,
  Moon,
  Navigation,
  ShoppingBag,
  Smile,
  Sparkles,
  Swords,
  TrendingUp,
  UsersRound,
  Wind,
  Zap,
} from "lucide-react";
import {
  activityBlockReason,
  caravanTravel,
  getAlabastaStatus,
  getCaravanForecast,
  getActivityCost,
  getActivityForecast,
  getActiveContract,
  getCareerPracticeGain,
  getCareerProgress,
  getEventChoiceForecast,
  getJayaStatus,
  getMarketQuotes,
  getParadiseStatus,
  getRegionalPorts,
  getRegionPassageBlockReason,
  getTravelCost,
  getTravelForecast,
  isPirateCareer,
  maxJournalEntries,
  performActivity,
  resolveEvent,
  travel,
} from "./sim";
import { getRouteDeliveryStatus } from "./sim/contracts";
import { alubarna, twinCape, whiskyPeak } from "./sim/content";
import type { ActivityId, GameState, Island } from "./sim";
import "./voyage.css";
import "./voyage-routes.css";

const activities = [
  {
    id: "work",
    label: "Travailler",
    description: "Prêter main-forte au port et toucher un salaire.",
    icon: BriefcaseBusiness,
  },
  {
    id: "train",
    label: "S’entraîner",
    description: "Perfectionner sa technique pour les jours difficiles.",
    icon: Swords,
  },
  {
    id: "explore",
    label: "Explorer",
    description: "Suivre les chemins de traverse et tenter sa chance.",
    icon: Compass,
  },
  {
    id: "rest",
    label: "Se reposer",
    description: "Récupérer ses forces et reprendre son souffle.",
    icon: Moon,
  },
  {
    id: "trade",
    label: "Commercer",
    description: "Acheter des provisions chez les marchands de l’île.",
    icon: ShoppingBag,
  },
] as const satisfies readonly {
  id: ActivityId;
  label: string;
  description: string;
  icon: typeof Anchor;
}[];

const statistics = [
  { id: "health", label: "Santé", icon: HeartPulse, hue: "rose" },
  { id: "energy", label: "Énergie", icon: Zap, hue: "gold" },
  { id: "morale", label: "Moral", icon: Smile, hue: "green" },
  { id: "skill", label: "Compétence", icon: Flame, hue: "orange" },
  { id: "reputation", label: "Réputation", icon: TrendingUp, hue: "blue" },
  { id: "coins", label: "Pièces", icon: Coins, hue: "gold" },
] as const;

const formatNumber = new Intl.NumberFormat("fr");
const formatDelta = new Intl.NumberFormat("fr", { signDisplay: "exceptZero" });
const formatPercent = new Intl.NumberFormat("fr", { style: "percent" });
const statLabels = new Map(
  statistics.map(({ id, label }) => [id, label.toLocaleLowerCase("fr")]),
);
const formatHour = (hour: number) => `${String(hour).padStart(2, "0")} h`;

type FeedbackPosition =
  | { kind: "activity"; id: ActivityId }
  | { kind: "arrival"; id: string }
  | { kind: "encounter" };

type TurnFeedback = {
  position: FeedbackPosition;
  entry: GameState["journal"][number];
};

function Cost({
  hours,
  energy,
  coins,
}: {
  hours: number;
  energy: number;
  coins: number;
}) {
  return (
    <span className="voyage-cost">
      <span>
        <Clock3 size={13} aria-hidden="true" />
        {hours} h
      </span>
      {energy > 0 && (
        <span>
          <Zap size={13} aria-hidden="true" />
          {energy} énergie
        </span>
      )}
      {coins > 0 && (
        <span>
          <Coins size={13} aria-hidden="true" />
          {coins} pièces
        </span>
      )}
    </span>
  );
}

function ActivityForecast({
  effects,
  eventChance,
}: ReturnType<typeof getActivityForecast>) {
  const relevant = effects.filter(
    ({ stat, max }) =>
      max > 0 || (stat !== "energy" && stat !== "coins" && max < 0),
  );
  if (relevant.length === 0 && eventChance === 0) return null;

  return (
    <span className="voyage-forecast">
      <ForecastEffects effects={relevant} />
      {eventChance > 0 && (
        <span className="voyage-event-chance">
          {eventChance === 1
            ? "Événement garanti"
            : `${formatPercent.format(eventChance)} de chance d’événement`}
        </span>
      )}
    </span>
  );
}

function ForecastEffects({
  effects,
}: Pick<ReturnType<typeof getActivityForecast>, "effects">) {
  return (
    <>
      {effects.map(({ stat, min, max }) => {
        let amount = formatDelta.format(max);
        if (min !== max) {
          amount =
            min === 0
              ? `jusqu’à ${amount}`
              : `${formatDelta.format(min)} à ${amount}`;
        }
        return (
          <span key={stat} className={max > 0 ? "voyage-gain" : "voyage-loss"}>
            {amount} {statLabels.get(stat)}
          </span>
        );
      })}
    </>
  );
}

function DeliveryEstimate({
  status,
  route,
  id,
}: {
  status: ReturnType<typeof getRouteDeliveryStatus>;
  route: "par la côte" | "au large" | "en caravane";
  id?: string;
}) {
  if (!status) return null;

  const landRoute = route === "en caravane";
  return (
    <p className="voyage-delivery-estimate" data-status={status} id={id}>
      {status === "possible"
        ? `Remise possible ${route}${landRoute ? "." : " sans événement."}`
        : `Trop tard ${route}${landRoute ? "." : ", même sans événement."}`}
    </p>
  );
}

function CaravanPassage({
  state,
  island,
  forecast,
  onTravel,
}: {
  state: GameState;
  island: Island;
  forecast: NonNullable<ReturnType<typeof getCaravanForecast>>;
  onTravel: () => void;
}) {
  const { cost, hot, effects, blockReason } = forecast;
  const forecastId = `voyage-caravan-forecast-${island.id}`;

  return (
    <div className="voyage-caravan">
      <div id={forecastId} className="voyage-caravan-forecast">
        <p data-hot={hot}>
          {hot
            ? "Chaleur du désert · +6 énergie au coût"
            : "Départ aux heures fraîches"}
        </p>
        <Cost {...cost} />
        <ForecastEffects
          effects={effects.filter(
            ({ stat }) => stat !== "energy" && stat !== "coins",
          )}
        />
        <DeliveryEstimate
          status={getRouteDeliveryStatus(state, island.id, cost.hours)}
          route="en caravane"
        />
        {blockReason && (
          <p className="voyage-island-block-reason">{blockReason}</p>
        )}
      </div>
      <button
        type="button"
        disabled={blockReason !== null}
        aria-describedby={forecastId}
        aria-label={`Prendre la caravane vers ${island.name}`}
        onClick={onTravel}
      >
        Prendre la caravane <ArrowRight size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

function OffshorePassage({
  state,
  island,
  coastalHours,
  onTravel,
}: {
  state: GameState;
  island: Island;
  coastalHours: number;
  onTravel: () => void;
}) {
  const {
    cost,
    effects,
    eventChance,
    weather,
    weatherLabel,
    blockReason,
    windDiscount,
    patrolChance,
  } = getTravelForecast(state, island.id, "offshore");
  const forecastId = `voyage-offshore-forecast-${island.id}`;

  return (
    <details className="voyage-offshore">
      <summary aria-label={`Passage au large vers ${island.name}`}>
        <Wind size={16} aria-hidden="true" />
        Passage au large
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="voyage-offshore-details">
        <div className="voyage-offshore-forecast" id={forecastId}>
          <p className="voyage-offshore-weather" data-weather={weather}>
            Météo du jour <strong>{weatherLabel}</strong>
          </p>
          <Cost {...cost} />
          <p className="voyage-offshore-saving">
            {coastalHours - cost.hours} h de moins que par la côte.
          </p>
          <ActivityForecast effects={effects} eventChance={eventChance} />
          <DeliveryEstimate
            status={getRouteDeliveryStatus(state, island.id, cost.hours)}
            route="au large"
          />
          {blockReason && (
            <p className="voyage-offshore-reason">{blockReason}</p>
          )}
        </div>
        <button
          type="button"
          disabled={blockReason !== null}
          aria-describedby={[
            forecastId,
            windDiscount > 0 && "voyage-wind-gift",
            patrolChance > 0 && "voyage-marine-risk",
          ]
            .filter(Boolean)
            .join(" ")}
          aria-label={`Prendre le large vers ${island.name}`}
          onClick={onTravel}
        >
          Prendre le large <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </details>
  );
}

export function Voyage({
  state,
  onChange,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
}) {
  const encounterRef = useRef<HTMLElement>(null);
  const activitiesRef = useRef<HTMLHeadingElement>(null);
  const arrivalRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState<TurnFeedback | null>(null);
  const recentEntry = state.journal[0];
  const location = state.islands.find((island) => island.id === state.location);
  const regionalPorts = getRegionalPorts(state);
  const seaPorts = regionalPorts.filter(
    ({ id }) =>
      id !== state.location &&
      id !== alubarna.id &&
      state.location !== alubarna.id,
  );
  const destination = seaPorts.find(
    ({ id }) => getRegionPassageBlockReason(state, id) === null,
  );
  const referencePort = destination ?? seaPorts[0];
  const coastalForecast = referencePort
    ? getTravelForecast(state, referencePort.id)
    : null;
  const passageBlock = destination
    ? (coastalForecast?.blockReason ?? null)
    : null;
  const coastalCost = coastalForecast?.cost ?? getTravelCost(state);
  const windDiscount = coastalForecast?.windDiscount ?? 0;
  const patrolChance = coastalForecast?.patrolChance ?? 0;
  const paradiseRoutes = getParadiseStatus(state).stage !== "none";
  const alabastaRoutes = getAlabastaStatus(state).stage !== "none";
  const jayaRoutes = getJayaStatus(state).stage !== "none";
  const showReverseMountain =
    !state.grandLine ||
    state.location === twinCape.id ||
    (state.location === whiskyPeak.id &&
      state.grandLine.littleGardenReadyAt === undefined);
  const pirate = isPirateCareer(state.character.career);
  const discoveries = regionalPorts.filter(({ id }) =>
    state.visited.includes(id),
  ).length;
  const career = getCareerProgress(state);
  const contractTarget = getActiveContract(state)?.contract.destinationId;
  const isDueling = state.pendingEvent?.id === "training-duel";
  const encounter = isDueling ? null : state.pendingEvent;
  const visibleFeedback =
    feedback?.entry === recentEntry && !state.pendingEvent ? feedback : null;

  useEffect(() => {
    if (encounter) {
      encounterRef.current?.focus();
      return;
    }

    if (visibleFeedback?.position.kind === "encounter") {
      activitiesRef.current?.focus();
    } else if (visibleFeedback?.position.kind === "arrival") {
      arrivalRef.current?.focus({ preventScroll: true });
    }

    if (visibleFeedback) {
      feedbackRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [encounter, visibleFeedback]);

  function applyTurn(next: GameState, position: FeedbackPosition) {
    if (next === state) return;
    setFeedback({ position, entry: next.journal[0] });
    onChange(next);
  }

  const feedbackText = visibleFeedback?.entry.text;
  const arrivalDescription =
    visibleFeedback?.position.kind === "arrival" ? location?.description : null;
  const resultText =
    arrivalDescription && feedbackText?.startsWith(arrivalDescription)
      ? feedbackText.slice(arrivalDescription.length).trim()
      : feedbackText;
  const turnResult = visibleFeedback && (
    <div className="voyage-turn-result" ref={feedbackRef}>
      <strong>{visibleFeedback.entry.title}</strong>
      {resultText && <p>{resultText}</p>}
    </div>
  );

  return (
    <section className="site-content voyage" aria-labelledby="voyage-title">
      <div className="voyage-masthead">
        <div className="voyage-masthead-content">
          <p>
            <MapPin size={16} aria-hidden="true" />
            {location?.name ?? "En mer"}
          </p>
          <h1 id="voyage-title" tabIndex={-1}>
            Carnet de voyage
          </h1>
          <div className="voyage-identity">
            {state.character.name} <span aria-hidden="true">·</span>{" "}
            {state.character.career}
          </div>
        </div>
        <div className="voyage-clock">
          <Clock3 size={20} aria-hidden="true" />
          <div>
            <strong>Jour {state.day}</strong>
            <span>{formatHour(state.hour)}</span>
          </div>
        </div>
        <Compass
          className="voyage-compass"
          aria-hidden="true"
          strokeWidth={0.75}
        />
      </div>

      <dl className="voyage-statistics" aria-label="Statistiques du personnage">
        {statistics.map(({ id, label, icon: Icon, hue }) => {
          const value = state.stats[id];
          return (
            <div className={`voyage-stat voyage-stat--${hue}`} key={id}>
              <dt>
                <Icon size={16} aria-hidden="true" />
                {label}
              </dt>
              <dd>
                <strong>{formatNumber.format(value)}</strong>
                {id !== "coins" && (
                  <>
                    <span> / 100</span>
                    <span className="voyage-meter" aria-hidden="true">
                      <span style={{ width: `${value}%` }} />
                    </span>
                  </>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      <nav className="voyage-shortcuts" aria-label="Raccourcis du carnet">
        <a href="#voyage-activities-title">
          <Compass size={16} aria-hidden="true" />
          Activités
        </a>
        <a href="#port-contacts-title">
          <UsersRound size={16} aria-hidden="true" />
          Contacts
        </a>
        <a href="#voyage-contracts-title">
          <BriefcaseBusiness size={16} aria-hidden="true" />
          Contrats
        </a>
        <a href="#voyage-market-title">
          <ShoppingBag size={16} aria-hidden="true" />
          Marché
        </a>
        <a href="#voyage-journal-title">
          <BookOpen size={16} aria-hidden="true" />
          Journal
        </a>
        <a href="#voyage-chart-title">
          <Navigation size={16} aria-hidden="true" />
          Carte
        </a>
      </nav>

      {encounter && (
        <section
          className="voyage-encounter"
          aria-labelledby="voyage-encounter-title"
          ref={encounterRef}
          tabIndex={-1}
        >
          <Sparkles size={24} aria-hidden="true" />
          <div>
            <h2 id="voyage-encounter-title">{encounter.title}</h2>
            <p>{encounter.text}</p>
            <div className="voyage-choices">
              {encounter.choices.map((choice) => {
                const effects = getEventChoiceForecast(state, choice.id);
                const labelId = `voyage-choice-${choice.id}`;
                const effectsId = `${labelId}-effects`;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    aria-labelledby={labelId}
                    aria-describedby={effectsId}
                    onClick={() =>
                      applyTurn(resolveEvent(state, choice.id), {
                        kind: "encounter",
                      })
                    }
                  >
                    <span className="voyage-choice-copy">
                      <span id={labelId}>{choice.label}</span>
                      <span className="voyage-forecast" id={effectsId}>
                        {effects.length > 0 ? (
                          <ForecastEffects effects={effects} />
                        ) : (
                          "Statistiques stables"
                        )}
                      </span>
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <div className="voyage-columns">
        <section
          className="voyage-panel voyage-activities-panel"
          aria-labelledby="voyage-activities-title"
        >
          <div className="voyage-section-heading">
            <div className="voyage-heading-row">
              <h2
                id="voyage-activities-title"
                ref={activitiesRef}
                tabIndex={-1}
              >
                Activités
              </h2>
              <div className="voyage-activity-links">
                {pirate && (
                  <a
                    className="voyage-activity-link"
                    href="#voyage-pirate-title"
                  >
                    <Flag size={17} aria-hidden="true" />
                    Pavillon
                  </a>
                )}
                <a className="voyage-activity-link" href="#voyage-duel-title">
                  <Swords size={17} aria-hidden="true" />
                  Duel
                </a>
                <a className="voyage-activity-link" href="#voyage-gifts-title">
                  <Sparkles size={17} aria-hidden="true" />
                  Dons
                </a>
                <a className="voyage-activity-link" href="#voyage-career-title">
                  <GraduationCap size={17} aria-hidden="true" />
                  Carrière · {career.rank}
                </a>
              </div>
            </div>
            {encounter && (
              <p>Choisissez une réponse à l’événement pour continuer.</p>
            )}
            {isDueling && (
              <p>
                Terminez le duel ou retirez-vous pour reprendre vos activités.
              </p>
            )}
          </div>
          {visibleFeedback?.position.kind === "encounter" && turnResult}
          <div className="voyage-actions">
            {activities.map(({ id, label, description, icon: Icon }) => {
              const reason = activityBlockReason(state, id);
              return (
                <div className="voyage-action-card" key={id}>
                  <button
                    className="voyage-action"
                    type="button"
                    disabled={reason !== null}
                    aria-labelledby={`voyage-action-${id}`}
                    aria-describedby={`voyage-action-desc-${id}`}
                    onClick={() =>
                      applyTurn(performActivity(state, id), {
                        kind: "activity",
                        id,
                      })
                    }
                  >
                    <span className="voyage-action-icon">
                      <Icon size={21} aria-hidden="true" />
                    </span>
                    <span className="voyage-action-text">
                      <strong id={`voyage-action-${id}`}>{label}</strong>
                      <span
                        className="voyage-action-details"
                        id={`voyage-action-desc-${id}`}
                      >
                        <span>{description}</span>
                        <Cost {...getActivityCost(state, id)} />
                        <ActivityForecast {...getActivityForecast(state, id)} />
                        {!reason && getCareerPracticeGain(state, id) > 0 && (
                          <span className="voyage-practice">
                            +1 point de pratique
                          </span>
                        )}
                        {reason && !state.pendingEvent && (
                          <span className="voyage-blocked">{reason}</span>
                        )}
                      </span>
                    </span>
                    <ArrowRight
                      className="voyage-action-arrow"
                      size={18}
                      aria-hidden="true"
                    />
                  </button>
                  {visibleFeedback?.position.kind === "activity" &&
                    visibleFeedback.position.id === id &&
                    turnResult}
                </div>
              );
            })}
          </div>
          <TrainingDuel state={state} onChange={onChange} />
        </section>

        <div className="voyage-career-panel">
          {pirate && <PirateCareer state={state} onChange={onChange} />}
          <CareerProgress state={state} onChange={onChange} />
        </div>

        <div className="voyage-gifts-panel">
          <DawnGifts state={state} onChange={onChange} />
        </div>

        <div className="voyage-contacts-panel">
          <PortContacts state={state} onChange={onChange} />
        </div>

        <div className="voyage-contracts-panel">
          <PortContracts state={state} onChange={onChange} />
        </div>

        <div className="voyage-market-panel">
          <PortMarket state={state} onChange={onChange} />
        </div>

        <section
          className="voyage-panel voyage-journal-panel"
          aria-labelledby="voyage-journal-title"
        >
          <div className="voyage-section-heading">
            <h2 id="voyage-journal-title" tabIndex={-1}>
              <BookOpen size={22} aria-hidden="true" />
              Journal de bord
            </h2>
            {state.turn >= maxJournalEntries && (
              <p id="voyage-journal-note">
                Les {maxJournalEntries} dernières entrées sont conservées.
              </p>
            )}
          </div>
          <p className="voyage-sr-only" role="status" aria-atomic="true">
            {recentEntry &&
              `Jour ${recentEntry.day}, ${formatHour(recentEntry.hour)}. ${recentEntry.title}. ${recentEntry.text}`}
          </p>
          {state.journal.length > 0 ? (
            <ol
              className="voyage-journal"
              role="list"
              tabIndex={0}
              aria-label="Historique des événements"
              aria-describedby={
                state.turn >= maxJournalEntries
                  ? "voyage-journal-note"
                  : undefined
              }
            >
              {state.journal.map((entry) => (
                <li key={entry.id}>
                  <div className="voyage-entry-date">
                    Jour {entry.day} <span aria-hidden="true">·</span>{" "}
                    {formatHour(entry.hour)}
                  </div>
                  <strong>{entry.title}</strong>
                  <p>{entry.text}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="voyage-empty">
              Les prochains événements de votre voyage apparaîtront ici.
            </p>
          )}
        </section>

        <aside className="voyage-chart" aria-labelledby="voyage-chart-title">
          <div className="voyage-chart-heading">
            <div className="voyage-chart-icon">
              <Navigation size={22} aria-hidden="true" />
            </div>
            <h2 id="voyage-chart-title" tabIndex={-1}>
              Carte des îles
            </h2>
            <p className="voyage-chart-region">
              <span>
                {state.grandLine ? "Grand Line · Paradis" : "East Blue"}
              </span>
              <a href="#voyage-atlas-title">Atlas de One Piece</a>
              {showReverseMountain && (
                <a href="#voyage-grand-line-title">
                  {state.grandLine ? "Log Pose" : "Reverse Mountain"}
                </a>
              )}
              {paradiseRoutes && (
                <a href="#voyage-paradise-title">Routes du Paradis</a>
              )}
              {alabastaRoutes && (
                <a href="#voyage-alabasta-title">Routes d’Alabasta</a>
              )}
              {jayaRoutes && <a href="#voyage-jaya-title">Routes de Jaya</a>}
            </p>
            {state.location !== alubarna.id && (
              <div className="voyage-coastal-cost" id="voyage-coastal-cost">
                <strong>Route côtière</strong>
                <Cost {...coastalCost} />
              </div>
            )}
            {windDiscount > 0 && (
              <p className="voyage-wind-gift" id="voyage-wind-gift">
                <Wind size={14} aria-hidden="true" />
                Souffle des alizés · {windDiscount} énergie économisée au
                prochain départ
              </p>
            )}
            {patrolChance > 0 && (
              <p className="voyage-chart-reason" id="voyage-marine-risk">
                {formatPercent.format(patrolChance)} de risque de patrouille de
                la Marine
              </p>
            )}
            <p className="voyage-chart-progress">
              {discoveries}{" "}
              {discoveries === 1 ? "île découverte" : "îles découvertes"} sur{" "}
              {regionalPorts.length}
            </p>
            {passageBlock && (
              <p className="voyage-chart-reason" id="voyage-passage-block">
                {passageBlock}
              </p>
            )}
          </div>
          {regionalPorts.length ? (
            <ul className="voyage-islands" role="list">
              {regionalPorts.map((island) => {
                const current = island.id === state.location;
                const visited = state.visited.includes(island.id);
                const routeBlock = getRegionPassageBlockReason(
                  state,
                  island.id,
                );
                const routeBlockId = `voyage-route-block-${island.id}`;
                const delivery = island.id === contractTarget;
                const caravan = getCaravanForecast(state, island.id);
                const deliveryStatus = routeBlock
                  ? null
                  : getRouteDeliveryStatus(state, island.id, coastalCost.hours);
                const deliveryEstimateId = `voyage-coastal-delivery-${island.id}`;
                const specialty = getMarketQuotes(state, island.id).sort(
                  (first, second) => first.buy - second.buy,
                )[0];
                return (
                  <li
                    key={island.id}
                    className={current ? "voyage-island-current" : undefined}
                  >
                    {current ? (
                      <Anchor size={17} aria-hidden="true" />
                    ) : (
                      <MapPin size={17} aria-hidden="true" />
                    )}
                    <div>
                      <h3
                        id={`voyage-island-${island.id}`}
                        ref={current ? arrivalRef : undefined}
                        tabIndex={-1}
                      >
                        {island.name}
                      </h3>
                      <p>{island.description}</p>
                      {specialty && (
                        <p className="voyage-island-specialty">
                          Spécialité locale · {specialty.name}
                        </p>
                      )}
                      {delivery && (
                        <a
                          className="voyage-island-link"
                          href="#voyage-contracts-title"
                        >
                          <BriefcaseBusiness size={14} aria-hidden="true" />
                          Destination du contrat
                        </a>
                      )}
                      {current ? (
                        <>
                          <span className="voyage-port">Escale actuelle</span>
                          <a
                            className="voyage-island-link"
                            href="#voyage-market-title"
                          >
                            <ShoppingBag size={14} aria-hidden="true" />
                            Marché de cette escale
                          </a>
                          {visibleFeedback?.position.kind === "arrival" &&
                            visibleFeedback.position.id === island.id &&
                            turnResult}
                        </>
                      ) : caravan ? (
                        <>
                          {visited && (
                            <span className="voyage-port">Déjà visitée</span>
                          )}
                          <CaravanPassage
                            state={state}
                            island={island}
                            forecast={caravan}
                            onTravel={() =>
                              applyTurn(caravanTravel(state, island.id), {
                                kind: "arrival",
                                id: island.id,
                              })
                            }
                          />
                        </>
                      ) : (
                        <>
                          {visited && (
                            <span className="voyage-port">Déjà visitée</span>
                          )}
                          <DeliveryEstimate
                            status={deliveryStatus}
                            route="par la côte"
                            id={deliveryEstimateId}
                          />
                          {routeBlock && (
                            <p
                              id={routeBlockId}
                              className="voyage-island-block-reason"
                            >
                              {routeBlock}
                            </p>
                          )}
                          <button
                            type="button"
                            disabled={
                              routeBlock !== null || passageBlock !== null
                            }
                            aria-describedby={[
                              state.location !== alubarna.id &&
                                "voyage-coastal-cost",
                              windDiscount > 0 && "voyage-wind-gift",
                              patrolChance > 0 && "voyage-marine-risk",
                              passageBlock && "voyage-passage-block",
                              routeBlock && routeBlockId,
                              deliveryStatus && deliveryEstimateId,
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            aria-label={`Naviguer vers ${island.name}`}
                            onClick={() =>
                              applyTurn(travel(state, island.id), {
                                kind: "arrival",
                                id: island.id,
                              })
                            }
                          >
                            Naviguer <ArrowRight size={15} aria-hidden="true" />
                          </button>
                          {state.location !== alubarna.id &&
                            island.id !== alubarna.id && (
                              <OffshorePassage
                                key={state.location}
                                state={state}
                                island={island}
                                coastalHours={coastalCost.hours}
                                onTravel={() =>
                                  applyTurn(
                                    travel(state, island.id, "offshore"),
                                    {
                                      kind: "arrival",
                                      id: island.id,
                                    },
                                  )
                                }
                              />
                            )}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="voyage-empty">Aucune destination disponible.</p>
          )}
          {showReverseMountain && (
            <GrandLinePassage state={state} onChange={onChange} />
          )}
          <ParadiseRoutes state={state} onChange={onChange} />
          <AlabastaRoutes state={state} onChange={onChange} />
          <JayaRoutes state={state} onChange={onChange} />
        </aside>
        <div className="voyage-atlas-panel">
          <OnePieceAtlas />
        </div>
      </div>
    </section>
  );
}
