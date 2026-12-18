import { useEffect, useRef, useState, type MouseEventHandler } from "react";
import { CareerProgress } from "./CareerProgress";
import {
  formatContractDuration,
  remainingContractHours,
} from "./contractDisplay";
import { DawnGifts } from "./DawnGifts";
import { PirateCareer } from "./PirateCareer";
import { Powers } from "./Powers";
import { PortContacts } from "./PortContacts";
import { PortContracts } from "./PortContracts";
import { PortMarket } from "./PortMarket";
import { TrainingDuel } from "./TrainingDuel";
import { ActivityForecast, Cost, ForecastEffects } from "./VoyageForecast";
import { VoyageMap } from "./VoyageMap";
import { routeShortcut } from "./voyageShortcut";
import { VoyageNavigation } from "./VoyageNavigation";
import { crewViews, portViews, useVoyageView } from "./useVoyageView";
import {
  Anchor,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Clock3,
  Coins,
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
  Zap,
} from "lucide-react";
import {
  activityBlockReason,
  getActivityCost,
  getActivityForecast,
  getActiveContract,
  getCareerPracticeGain,
  getEventChoiceForecast,
  getEventChoiceLabel,
  isPirateCareer,
  maxJournalEntries,
  performActivity,
  resolveEvent,
} from "./sim";
import { activities as simulationActivities } from "./sim/content";
import { reverseMountainJournalTitle } from "./sim/grand-line";
import { travelJournalTitle } from "./sim/navigation";
import { getActivityFruitNote } from "./sim/powerEffects";
import type { ActivityId, GameState } from "./sim";
import "./voyage.css";

const activities = [
  {
    id: "work",
    label: "Travailler",
    icon: BriefcaseBusiness,
  },
  {
    id: "train",
    label: "S’entraîner",
    icon: Swords,
  },
  {
    id: "explore",
    label: "Explorer",
    icon: Compass,
  },
  {
    id: "rest",
    label: "Se reposer",
    icon: Moon,
  },
  {
    id: "trade",
    label: "Commercer",
    icon: ShoppingBag,
  },
] as const satisfies readonly {
  id: ActivityId;
  label: string;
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
const formatHour = (hour: number) => `${String(hour).padStart(2, "0")} h`;

function recoveryReturnLabel(returnTo: string) {
  if (returnTo === "powers-haki-title") return "Retour aux pouvoirs";
  if (returnTo === "voyage-grand-line-title")
    return "Retour à Reverse Mountain";
  if (returnTo === "voyage-water-seven-title") return "Retour à Water Seven";
  if (returnTo === "voyage-log-pose-title") return "Retour au Log Pose";
  if (returnTo === "voyage-sky-title") return "Retour aux routes célestes";
  if (returnTo.startsWith("voyage-offshore-summary-"))
    return "Retour au passage au large";
  if (returnTo.startsWith("voyage-island-")) return "Retour à l’escale";
  return "Retour aux départs";
}

type FeedbackPosition =
  | { kind: "activity"; id: ActivityId }
  | { kind: "arrival"; id: string }
  | { kind: "encounter"; activity?: ActivityId; resumeLogPose?: boolean };

type TurnFeedback = {
  position: FeedbackPosition;
  entry: GameState["journal"][number];
};

export function Voyage({
  state,
  onChange,
  onOpenSaves,
}: {
  state: GameState;
  onChange: (next: GameState) => void;
  onOpenSaves: MouseEventHandler<HTMLButtonElement>;
}) {
  const encounterRef = useRef<HTMLElement>(null);
  const activitiesRef = useRef<HTMLHeadingElement>(null);
  const arrivalRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDListElement>(null);
  const [feedback, setFeedback] = useState<TurnFeedback | null>(null);
  const [showQuickStats, setShowQuickStats] = useState(false);
  const recentEntry = state.journal[0];
  const location = state.islands.find((island) => island.id === state.location);
  const pirate = isPirateCareer(state.character.career);
  const isDueling = state.pendingEvent?.id === "training-duel";
  const { active, port, crew, target, returnTo, navigate, open } =
    useVoyageView(isDueling, pirate);
  const encounter = isDueling ? null : state.pendingEvent;
  const sourceActivity = encounter
    ? activities.find(
        ({ id }) => simulationActivities[id].title === recentEntry?.title,
      )?.id
    : undefined;
  const arrivalAfterEncounter =
    encounter &&
    location &&
    recentEntry?.title === travelJournalTitle(location.name)
      ? location.id
      : null;
  const inlineEncounter = Boolean(sourceActivity && active === "stop");
  const visibleFeedback =
    feedback?.entry === recentEntry && !state.pendingEvent ? feedback : null;
  const resultActivity =
    visibleFeedback?.position.kind === "encounter"
      ? visibleFeedback.position.activity
      : undefined;
  const contract = getActiveContract(state);
  const freightPort =
    contract &&
    state.islands.find(({ id }) => id === contract.contract.destinationId);
  const freightHours = contract
    ? remainingContractHours(state, contract.dueAt)
    : 0;
  const route = routeShortcut(state);
  const findFruit = state.location === "water-seven" && !state.powers?.fruit;
  const discoverHaki = state.location === "twin-cape" && !state.powers?.haki;
  const showPowerLink = (findFruit || discoverHaki) && !state.pendingEvent;

  useEffect(() => {
    if (!statsRef.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowQuickStats(entry.intersectionRatio < 0.1);
      },
      { threshold: 0.1 },
    );
    observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (encounter) {
      encounterRef.current?.focus({ preventScroll: true });
      encounterRef.current?.scrollIntoView({ block: "nearest" });
      return;
    }

    if (visibleFeedback?.position.kind === "encounter") {
      const heading = activitiesRef.current;
      if (
        !visibleFeedback.position.activity &&
        !visibleFeedback.position.resumeLogPose &&
        heading &&
        !heading.closest("[hidden]")
      )
        heading.focus();
      else feedbackRef.current?.focus({ preventScroll: true });
    } else if (visibleFeedback?.position.kind === "arrival") {
      const heading = arrivalRef.current;
      if (heading && document.activeElement !== heading) {
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: "start" });
      }
      return;
    }

    if (visibleFeedback)
      feedbackRef.current?.scrollIntoView({ block: "nearest" });
  }, [encounter, visibleFeedback]);

  function applyTurn(next: GameState, position: FeedbackPosition) {
    if (next === state) return;
    setFeedback({ position, entry: next.journal[0] });
    onChange(next);
    if (position.kind === "arrival" && !next.pendingEvent) {
      open(`voyage-island-${position.id}`);
    }
  }

  const feedbackText = visibleFeedback?.entry.text;
  const arrivalDescription =
    visibleFeedback?.position.kind === "arrival" ? location?.description : null;
  const resultText =
    arrivalDescription && feedbackText?.startsWith(arrivalDescription)
      ? feedbackText.slice(arrivalDescription.length).trim()
      : feedbackText;
  const turnResult = visibleFeedback && (
    <div className="voyage-turn-result" ref={feedbackRef} tabIndex={-1}>
      <strong>{visibleFeedback.entry.title}</strong>
      {resultText && <p>{resultText}</p>}
      {visibleFeedback.position.kind === "activity" &&
        visibleFeedback.position.id === "rest" &&
        target !== "voyage-activity-control-rest" &&
        !contract &&
        route && (
          <a className="voyage-return-link" href={`#${route.id}`}>
            {route.label} <ArrowRight size={16} aria-hidden="true" />
          </a>
        )}
      {visibleFeedback.position.kind === "encounter" &&
        visibleFeedback.position.resumeLogPose && (
          <a className="voyage-return-link" href="#voyage-log-pose-title">
            Reprendre le Log Pose <ArrowRight size={16} aria-hidden="true" />
          </a>
        )}
    </div>
  );
  const arrivalId =
    visibleFeedback?.position.kind === "arrival"
      ? visibleFeedback.position.id
      : undefined;

  const encounterPanel = encounter && (
    <section
      className="voyage-encounter"
      aria-labelledby="voyage-encounter-title"
      ref={encounterRef}
      tabIndex={-1}
    >
      <Sparkles size={24} aria-hidden="true" />
      <div>
        <h2 id="voyage-encounter-title" tabIndex={-1}>
          {encounter.title}
        </h2>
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
                  applyTurn(
                    resolveEvent(state, choice.id),
                    arrivalAfterEncounter
                      ? { kind: "arrival", id: arrivalAfterEncounter }
                      : {
                          kind: "encounter",
                          activity: sourceActivity,
                          resumeLogPose:
                            recentEntry?.title === reverseMountainJournalTitle,
                        },
                  )
                }
              >
                <span className="voyage-choice-copy">
                  <span id={labelId}>{getEventChoiceLabel(state, choice)}</span>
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
  );

  return (
    <section
      className="site-content voyage voyage-interface"
      aria-labelledby="voyage-title"
      data-location={state.location}
      onClick={navigate}
    >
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

      <dl
        className="voyage-statistics"
        ref={statsRef}
        aria-label="Statistiques du personnage"
      >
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

      <p className="voyage-sr-only" role="status" aria-atomic="true">
        {recentEntry &&
          `Jour ${recentEntry.day}, ${formatHour(recentEntry.hour)}. ${recentEntry.title}. ${recentEntry.text}`}
      </p>
      {!inlineEncounter && encounterPanel}

      <div className="voyage-workspace">
        <VoyageNavigation
          active={active}
          onOpenSaves={onOpenSaves}
          quickStats={
            showQuickStats
              ? { ...state.stats, hour: formatHour(state.hour) }
              : undefined
          }
        />
        <div className="voyage-page">
          {encounter && active !== "stop" && (
            <a className="voyage-priority-link" href="#voyage-encounter-title">
              <Sparkles size={18} aria-hidden="true" /> Retour à la rencontre
            </a>
          )}
          {isDueling && (active !== "crew" || crew !== "voyage-duel-title") && (
            <a className="voyage-priority-link" href="#voyage-duel-title">
              <Swords size={18} aria-hidden="true" /> Reprendre le duel
            </a>
          )}
          {active !== "stop" &&
            visibleFeedback?.position.kind === "encounter" &&
            turnResult}
          <div className="voyage-view" hidden={active !== "stop"}>
            <section
              className="voyage-panel voyage-activities-panel"
              aria-labelledby="voyage-activities-title"
            >
              <div className="voyage-section-heading">
                <h2
                  id="voyage-activities-title"
                  ref={activitiesRef}
                  tabIndex={-1}
                >
                  Activités
                </h2>
              </div>
              {visibleFeedback?.position.kind === "encounter" &&
                active === "stop" &&
                !resultActivity &&
                turnResult}
              {(route || contract || showPowerLink) && (
                <div className="voyage-stop-links">
                  {route && (
                    <a className="voyage-priority-link" href={`#${route.id}`}>
                      <Navigation size={18} aria-hidden="true" /> {route.label}
                      <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  )}
                  {contract && (
                    <a
                      className="voyage-priority-link voyage-freight-link"
                      href="#voyage-contracts-title"
                      data-expired={freightHours === 0}
                    >
                      <BriefcaseBusiness size={18} aria-hidden="true" />
                      <span>
                        <strong>
                          Fret vers{" "}
                          {freightPort?.name ?? "l’escale de livraison"}
                        </strong>
                        <small>
                          {freightHours === 0
                            ? "Délai expiré"
                            : freightHours >= 24
                              ? `${formatContractDuration(freightHours)} avant l’échéance`
                              : `${freightHours} h restante${freightHours > 1 ? "s" : ""}`}
                        </small>
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  )}
                  {showPowerLink && (
                    <a
                      className="voyage-priority-link"
                      href="#voyage-powers-title"
                    >
                      <Sparkles size={18} aria-hidden="true" />{" "}
                      {findFruit
                        ? "Découvrir les Fruits du Démon"
                        : "Découvrir le Haki"}
                      <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
              <div className="voyage-actions">
                {activities.map(({ id, label, icon: Icon }) => {
                  const reason = activityBlockReason(state, id);
                  const cost = getActivityCost(state, id);
                  const expiresFreight =
                    !reason && freightHours > 0 && cost.hours >= freightHours;
                  return (
                    <div className="voyage-action-card" key={id}>
                      <button
                        className="voyage-action"
                        id={`voyage-activity-control-${id}`}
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
                            <Cost {...cost} />
                            <ActivityForecast
                              {...getActivityForecast(state, id)}
                            />
                            {getActivityFruitNote(state, id) && (
                              <span className="voyage-practice">
                                Fruit du Démon actif
                              </span>
                            )}
                            {!reason &&
                              getCareerPracticeGain(state, id) > 0 && (
                                <span className="voyage-practice">
                                  +1 point de pratique
                                </span>
                              )}
                            {expiresFreight && (
                              <span className="voyage-freight-warning">
                                Cette action fera expirer le fret.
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
                      {inlineEncounter &&
                        sourceActivity === id &&
                        encounterPanel}
                      {active === "stop" &&
                        ((visibleFeedback?.position.kind === "activity" &&
                          visibleFeedback.position.id === id) ||
                          resultActivity === id) &&
                        turnResult}
                      {!state.pendingEvent &&
                        target === `voyage-activity-control-${id}` && (
                          <a
                            className="voyage-return-link"
                            href={`#${returnTo}`}
                          >
                            {recoveryReturnLabel(returnTo)}
                            <ArrowRight size={16} aria-hidden="true" />
                          </a>
                        )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="voyage-view" hidden={active !== "map"}>
            <VoyageMap
              state={state}
              target={target}
              onChange={onChange}
              onTravel={(next, id) => applyTurn(next, { kind: "arrival", id })}
              arrivalRef={arrivalRef}
              arrivalId={arrivalId}
              turnResult={turnResult}
            />
          </div>

          <section
            className="voyage-view"
            hidden={active !== "port"}
            aria-labelledby="voyage-port-title"
          >
            <div className="voyage-view-heading">
              <h2 id="voyage-port-title" tabIndex={-1}>
                Port
              </h2>
            </div>
            <nav className="voyage-subnavigation" aria-label="Services du port">
              {portViews.map(({ id, label }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={port === id ? "page" : undefined}
                >
                  {label}
                </a>
              ))}
            </nav>
            <div
              className="voyage-subview"
              hidden={port !== "port-contacts-title"}
            >
              <PortContacts state={state} onChange={onChange} />
            </div>
            <div
              className="voyage-subview"
              hidden={port !== "voyage-contracts-title"}
            >
              <PortContracts state={state} onChange={onChange} />
            </div>
            <div
              className="voyage-subview"
              hidden={port !== "voyage-market-title"}
            >
              <PortMarket state={state} onChange={onChange} />
            </div>
          </section>

          <section
            className="voyage-view"
            hidden={active !== "crew"}
            aria-labelledby="voyage-crew-title"
          >
            <div className="voyage-view-heading">
              <h2 id="voyage-crew-title" tabIndex={-1}>
                Équipage
              </h2>
            </div>
            <nav
              className="voyage-subnavigation voyage-crew-navigation"
              aria-label="Options d’équipage"
            >
              {crewViews
                .filter(({ id }) => pirate || id !== "voyage-pirate-title")
                .map(({ id, label }) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    aria-current={crew === id ? "page" : undefined}
                  >
                    {label}
                  </a>
                ))}
            </nav>
            <div
              className="voyage-subview"
              hidden={crew !== "voyage-career-title"}
            >
              <CareerProgress state={state} onChange={onChange} />
            </div>
            {pirate && (
              <div
                className="voyage-subview"
                hidden={crew !== "voyage-pirate-title"}
              >
                <PirateCareer state={state} onChange={onChange} />
              </div>
            )}
            <div
              className="voyage-subview"
              hidden={crew !== "voyage-gifts-title"}
            >
              <DawnGifts state={state} onChange={onChange} />
            </div>
            {active === "crew" && crew === "voyage-powers-title" && (
              <div className="voyage-subview">
                <Powers
                  state={state}
                  onChange={onChange}
                  freightHours={freightHours}
                />
              </div>
            )}
            <div
              className="voyage-subview"
              hidden={crew !== "voyage-duel-title"}
            >
              <TrainingDuel state={state} onChange={onChange} />
            </div>
          </section>

          <div className="voyage-view" hidden={active !== "journal"}>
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
          </div>
        </div>
      </div>
    </section>
  );
}
