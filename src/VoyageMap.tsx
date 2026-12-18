import type { ReactNode, RefObject } from "react";
import {
  Anchor,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ChevronDown,
  Hammer,
  LockKeyhole,
  MapPin,
  Navigation,
  ShoppingBag,
  Wind,
} from "lucide-react";
import { AlabastaRoutes } from "./AlabastaRoutes";
import { GrandLinePassage } from "./GrandLinePassage";
import { JayaRoutes } from "./JayaRoutes";
import { OnePieceAtlas } from "./OnePieceAtlas";
import { ParadiseRoutes } from "./ParadiseRoutes";
import { SkyRoutes } from "./SkyRoutes";
import { VoyageRecoveryLink } from "./VoyageRecoveryLink";
import { Cost, ActivityForecast, ForecastEffects } from "./VoyageForecast";
import { WaterSevenRoutes } from "./WaterSevenRoutes";
import {
  caravanTravel,
  getActiveContract,
  getAlabastaStatus,
  getCaravanForecast,
  getContractBlockReason,
  getJayaStatus,
  getMarketQuotes,
  getParadiseStatus,
  getRegionalPorts,
  getRegionPassageBlockReason,
  getSkyStatus,
  getTravelCost,
  getTravelForecast,
  getWaterSevenStatus,
  travel,
} from "./sim";
import type { GameState, Island } from "./sim";
import {
  alubarna,
  jaya,
  loguetown,
  skypiea,
  twinCape,
  whiskyPeak,
} from "./sim/content";
import { getRouteDeliveryStatus } from "./sim/contracts";
import { riggingSaving } from "./sim/costs";
import "./voyage-routes.css";
import "./voyage-map.css";

const formatPercent = new Intl.NumberFormat("fr", { style: "percent" });

function portSpecialty(state: GameState, islandId: string) {
  return getMarketQuotes(state, islandId).sort(
    (first, second) => first.buy - second.buy,
  )[0]?.name;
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
  routeOpen,
  onTravel,
}: {
  state: GameState;
  island: Island;
  forecast: NonNullable<ReturnType<typeof getCaravanForecast>>;
  routeOpen: boolean;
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
      {blockReason && routeOpen && (
        <VoyageRecoveryLink
          state={state}
          cost={cost}
          returnTo={`voyage-island-${island.id}`}
        />
      )}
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
    hullProtection,
    patrolChance,
  } = getTravelForecast(state, island.id, "offshore");
  const forecastId = `voyage-offshore-forecast-${island.id}`;
  const summaryId = `voyage-offshore-summary-${island.id}`;

  return (
    <details className="voyage-offshore">
      <summary
        id={summaryId}
        tabIndex={0}
        aria-label={`Passage au large vers ${island.name}`}
      >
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
          {hullProtection > 0 && (
            <p className="voyage-offshore-saving">
              Coque renforcée · {hullProtection} points de santé préservés
            </p>
          )}
          <DeliveryEstimate
            status={getRouteDeliveryStatus(state, island.id, cost.hours)}
            route="au large"
          />
          {blockReason && (
            <p className="voyage-offshore-reason">{blockReason}</p>
          )}
        </div>
        {blockReason && (
          <VoyageRecoveryLink state={state} cost={cost} returnTo={summaryId} />
        )}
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

interface VoyageMapProps {
  state: GameState;
  target: string;
  onChange: (next: GameState) => void;
  onTravel: (next: GameState, id: string) => void;
  arrivalRef: RefObject<HTMLHeadingElement | null>;
  arrivalId?: string;
  turnResult: ReactNode;
}

export function VoyageMap({
  state,
  target,
  onChange,
  onTravel,
  arrivalRef,
  arrivalId,
  turnResult,
}: VoyageMapProps) {
  const regionalPorts = getRegionalPorts(state);
  const inSky = state.location === skypiea.id;
  const canSail = !inSky && state.location !== alubarna.id;
  const skyRoutes = getSkyStatus(state).stage !== "none";
  const skyDestination = inSky ? jaya.id : skypiea.id;
  const destinations = regionalPorts
    .filter(({ id }) => id !== state.location)
    .map((island) => ({
      island,
      routeBlock: getRegionPassageBlockReason(state, island.id),
      caravan: getCaravanForecast(state, island.id),
      skyLink: skyRoutes && island.id === skyDestination,
    }));
  const currentPort = regionalPorts.find(({ id }) => id === state.location);
  const currentSpecialty = currentPort && portSpecialty(state, currentPort.id);
  const direct = destinations.filter(
    ({ routeBlock, caravan, skyLink }) => !routeBlock || caravan || skyLink,
  );
  const distant = destinations.filter(
    ({ routeBlock, caravan, skyLink }) => routeBlock && !caravan && !skyLink,
  );
  const seaPort = canSail
    ? direct.find(({ caravan, skyLink }) => !caravan && !skyLink)?.island
    : undefined;
  const coastalForecast = seaPort && getTravelForecast(state, seaPort.id);
  const passageBlock = coastalForecast?.blockReason ?? null;
  const coastalCost = coastalForecast?.cost ?? getTravelCost(state);
  const windDiscount = coastalForecast?.windDiscount ?? 0;
  const patrolChance = coastalForecast?.patrolChance ?? 0;
  const discoveries = regionalPorts.filter(({ id }) =>
    state.visited.includes(id),
  ).length;
  const contractTarget = getActiveContract(state)?.contract.destinationId;
  const canDeliverHere =
    state.location === contractTarget &&
    getContractBlockReason(state, "deliver") === null;

  const paradiseStage = getParadiseStatus(state).stage;
  const alabastaStage = getAlabastaStatus(state).stage;
  const jayaStage = getJayaStatus(state).stage;
  const waterSevenStage = getWaterSevenStatus(state).stage;
  const showReverseMountain =
    !state.grandLine ||
    state.location === twinCape.id ||
    (state.location === whiskyPeak.id &&
      state.grandLine.littleGardenReadyAt === undefined);
  const routes = [
    {
      anchor: "voyage-water-seven-title",
      label:
        waterSevenStage === "shipyard"
          ? "Chantier de Water Seven"
          : "Cap vers Water Seven",
      visible: waterSevenStage !== "none",
      priority: true,
      panel: <WaterSevenRoutes state={state} onChange={onChange} />,
    },
    {
      anchor: "voyage-sky-title",
      label: "Routes célestes",
      visible: skyRoutes,
      priority: true,
      panel: <SkyRoutes state={state} onChange={onChange} />,
    },
    {
      anchor: "voyage-jaya-title",
      label: "Routes de Jaya",
      visible: jayaStage !== "none",
      priority: jayaStage === "chart" || jayaStage === "investigate",
      panel: <JayaRoutes state={state} onChange={onChange} />,
    },
    {
      anchor: "voyage-alabasta-title",
      label: "Routes d’Alabasta",
      visible: alabastaStage !== "none",
      priority: alabastaStage === "chart" || alabastaStage === "prepare",
      panel: <AlabastaRoutes state={state} onChange={onChange} />,
    },
    {
      anchor: "voyage-paradise-title",
      label: "Routes du Paradis",
      visible: paradiseStage !== "none",
      priority:
        paradiseStage === "chart" ||
        paradiseStage === "tracking" ||
        paradiseStage === "expedition",
      panel: <ParadiseRoutes state={state} onChange={onChange} />,
    },
    {
      anchor: "voyage-grand-line-title",
      label: state.grandLine ? "Log Pose" : "Reverse Mountain",
      visible: showReverseMountain,
      priority: Boolean(state.grandLine) || state.location === loguetown.id,
      panel: <GrandLinePassage state={state} onChange={onChange} />,
    },
  ].filter(({ visible }) => visible);

  function renderPort(destination: (typeof destinations)[number]) {
    const { island, routeBlock, caravan, skyLink } = destination;
    const visited = state.visited.includes(island.id);
    const routeBlockId = `voyage-route-block-${island.id}`;
    const deliveryEstimateId = `voyage-coastal-delivery-${island.id}`;
    const delivery = island.id === contractTarget;
    const deliveryStatus = routeBlock
      ? null
      : getRouteDeliveryStatus(state, island.id, coastalCost.hours);
    const unavailable = routeBlock && !caravan && !skyLink;
    const seaPassage = !inSky && island.id !== skypiea.id && !caravan;
    const selected = target === `voyage-island-${island.id}`;
    const specialty = !unavailable && portSpecialty(state, island.id);
    const Icon = unavailable ? LockKeyhole : MapPin;

    return (
      <li key={island.id}>
        <Icon size={17} aria-hidden="true" />
        <div>
          <h3 id={`voyage-island-${island.id}`} tabIndex={-1}>
            {island.name}
          </h3>
          {!unavailable && <p>{island.description}</p>}
          {visited && <span className="voyage-port">Déjà visitée</span>}
          {specialty && (
            <p className="voyage-island-specialty">
              Spécialité locale · {specialty}
            </p>
          )}
          {delivery && (
            <a className="voyage-island-link" href="#voyage-contracts-title">
              <BriefcaseBusiness size={14} aria-hidden="true" /> Destination du
              contrat
            </a>
          )}
          {skyLink && (
            <a className="voyage-island-link" href="#voyage-sky-title">
              <Navigation size={14} aria-hidden="true" />
              {inSky ? "Préparer la descente" : "Préparer l’ascension"}
            </a>
          )}
          {caravan && (
            <CaravanPassage
              state={state}
              island={island}
              forecast={caravan}
              routeOpen={routeBlock === null}
              onTravel={() =>
                onTravel(caravanTravel(state, island.id), island.id)
              }
            />
          )}
          {unavailable && !inSky && (
            <p id={routeBlockId} className="voyage-island-block-reason">
              {routeBlock}
            </p>
          )}
          {seaPassage && (
            <>
              <DeliveryEstimate
                status={deliveryStatus}
                route="par la côte"
                id={deliveryEstimateId}
              />
              {!routeBlock && (
                <div className="voyage-fare">
                  <Cost {...coastalCost} showZeroEnergy />
                  {selected && passageBlock && (
                    <>
                      <p className="voyage-island-block-reason">
                        {passageBlock}
                      </p>
                      <VoyageRecoveryLink
                        state={state}
                        cost={coastalCost}
                        returnTo={target}
                      />
                    </>
                  )}
                </div>
              )}
              <button
                type="button"
                disabled={Boolean(routeBlock || passageBlock)}
                aria-describedby={
                  [
                    seaPort && "voyage-coastal-cost",
                    !routeBlock && windDiscount > 0 && "voyage-wind-gift",
                    !routeBlock && patrolChance > 0 && "voyage-marine-risk",
                    !routeBlock && passageBlock && "voyage-passage-block",
                    routeBlock && routeBlockId,
                    deliveryStatus && deliveryEstimateId,
                  ]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                aria-label={`Naviguer vers ${island.name}`}
                onClick={() => onTravel(travel(state, island.id), island.id)}
              >
                Naviguer <ArrowRight size={15} aria-hidden="true" />
              </button>
              {canSail && !unavailable && (
                <OffshorePassage
                  key={state.location}
                  state={state}
                  island={island}
                  coastalHours={coastalCost.hours}
                  onTravel={() =>
                    onTravel(travel(state, island.id, "offshore"), island.id)
                  }
                />
              )}
            </>
          )}
        </div>
      </li>
    );
  }

  return (
    <>
      <aside
        className="voyage-chart voyage-map"
        aria-labelledby="voyage-chart-title"
      >
        <div className="voyage-chart-heading">
          <div className="voyage-chart-icon">
            <Navigation size={22} aria-hidden="true" />
          </div>
          <h2 id="voyage-chart-title" tabIndex={-1}>
            Carte des îles
          </h2>
          <div className="voyage-chart-region">
            <span>
              {inSky
                ? "Îles célestes"
                : state.grandLine
                  ? "Grand Line · Paradis"
                  : "East Blue"}
            </span>
            <p className="voyage-chart-progress">
              {discoveries}{" "}
              {discoveries === 1 ? "île découverte" : "îles découvertes"} sur{" "}
              {regionalPorts.length}
            </p>
          </div>
          <nav className="voyage-map-routes" aria-label="Itinéraires et atlas">
            {!inSky && direct.length > 0 && (
              <a
                className="voyage-map-departure-link"
                href="#voyage-departures-title"
              >
                Départs directs <ArrowRight size={16} aria-hidden="true" />
              </a>
            )}
            {routes.map(({ anchor, label }) => (
              <a key={anchor} href={`#${anchor}`}>
                {label}
              </a>
            ))}
            <a href="#voyage-atlas-title">
              <BookOpen size={16} aria-hidden="true" /> Atlas de One Piece
            </a>
          </nav>
          {seaPort && (
            <div className="voyage-map-passage">
              <div className="voyage-coastal-cost" id="voyage-coastal-cost">
                <strong>Route côtière</strong>
                <Cost {...coastalCost} showZeroEnergy />
              </div>
              {state.grandLine?.waterSevenRefit === "rigging" && (
                <p className="voyage-wind-gift">
                  <Hammer size={14} aria-hidden="true" /> Gréement · réduction
                  de {riggingSaving} points d’énergie incluse
                </p>
              )}
              {windDiscount > 0 && (
                <p className="voyage-wind-gift" id="voyage-wind-gift">
                  <Wind size={14} aria-hidden="true" /> Souffle des alizés ·{" "}
                  {windDiscount} énergie économisée au prochain départ
                </p>
              )}
              {patrolChance > 0 && (
                <p className="voyage-chart-reason" id="voyage-marine-risk">
                  {formatPercent.format(patrolChance)} de risque de patrouille
                  de la Marine
                </p>
              )}
              {passageBlock && (
                <p className="voyage-chart-reason" id="voyage-passage-block">
                  {passageBlock}
                </p>
              )}
              {passageBlock && (
                <VoyageRecoveryLink state={state} cost={coastalCost} />
              )}
            </div>
          )}
        </div>
        {currentPort && (
          <ul
            className="voyage-islands voyage-map-current"
            aria-label="Escale actuelle"
            role="list"
          >
            <li className="voyage-island-current">
              <Anchor size={20} aria-hidden="true" />
              <div>
                <span className="voyage-port">Escale actuelle</span>
                <h3
                  id={`voyage-island-${currentPort.id}`}
                  ref={arrivalRef}
                  tabIndex={-1}
                >
                  {currentPort.name}
                </h3>
                {canDeliverHere && (
                  <a
                    className="voyage-priority-link voyage-arrival-freight"
                    href="#voyage-contracts-title"
                  >
                    <BriefcaseBusiness size={16} aria-hidden="true" /> Remettre
                    le fret <ArrowRight size={16} aria-hidden="true" />
                  </a>
                )}
                <p>{currentPort.description}</p>
                {currentSpecialty && (
                  <p className="voyage-island-specialty">
                    Spécialité locale · {currentSpecialty}
                  </p>
                )}
                <div className="voyage-map-current-actions">
                  {waterSevenStage === "shipyard" && (
                    <a
                      className="voyage-priority-link"
                      href="#voyage-water-seven-title"
                    >
                      <Hammer size={16} aria-hidden="true" /> Chantier de Water
                      Seven <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  )}
                  <a className="voyage-island-link" href="#voyage-market-title">
                    <ShoppingBag size={14} aria-hidden="true" /> Marché de cette
                    escale
                  </a>
                </div>
                {arrivalId === currentPort.id && turnResult}
              </div>
            </li>
          </ul>
        )}
        {[
          ...routes
            .filter(({ priority }) => priority)
            .map(({ anchor, panel }) => <div key={anchor}>{panel}</div>),
          direct.length > 0 && (
            <div className="voyage-map-group" key="departures">
              <h3 id="voyage-departures-title" tabIndex={-1}>
                Départs directs
              </h3>
              <ul className="voyage-islands voyage-map-departures" role="list">
                {direct.map(renderPort)}
              </ul>
            </div>
          ),
          ...routes
            .filter(({ priority }) => !priority)
            .map(({ anchor, panel }) => <div key={anchor}>{panel}</div>),
        ]}
        {distant.length > 0 && (
          <div className="voyage-map-group">
            <h3>Autres escales</h3>
            {inSky && (
              <p>Redescendez vers Jaya pour rejoindre les ports de la mer.</p>
            )}
            <ul className="voyage-islands voyage-map-unreachable" role="list">
              {distant.map(renderPort)}
            </ul>
          </div>
        )}
      </aside>
      <div className="voyage-atlas-panel">
        <OnePieceAtlas />
      </div>
    </>
  );
}
