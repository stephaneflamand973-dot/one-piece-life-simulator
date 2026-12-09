import { getCaravanForecast } from "./alabasta";
import { awardCareerPractice } from "./careers";
import { getTravelCost } from "./costs";
import { getRegionalPorts, getRegionPassageBlockReason } from "./grand-line";
import type { ActivePortContract, GameState, PortContract } from "./model";
import { hashSeed, randomStep } from "./random";
import { advanceTurn, portClock } from "./turn";

export { portClock } from "./turn";

const offerRotationHours = 48;
export const contractActionHours = 1;
const paperworkCost = { hours: contractActionHours, energy: 0, coins: 0 };
const cargoes = [
  "Caisses de semences",
  "Toiles de voilerie",
  "Lingots d’étain",
  "Pots de sel fumé",
  "Barils d’huile de lampe",
  "Tuiles d’argile",
];

export const contractLimits = {
  hours: [22, 36],
  deposit: [4, 8],
  coins: [22, 35],
  reputation: [3, 6],
} as const;

export function portContractId(
  originId: string,
  destinationId: string,
  offeredAt: number,
): string {
  return `${originId}/${Math.floor(offeredAt / offerRotationHours)}/${destinationId}`;
}

export function getActiveContract(state: GameState): ActivePortContract | null {
  return state.contractBook?.active ?? null;
}

export function getCompletedContracts(state: GameState): number {
  return state.contractBook?.completed ?? 0;
}

export function getPortContracts(state: GameState): PortContract[] {
  const hour = portClock(state.day, state.hour);
  if (
    getActiveContract(state) ||
    !Number.isSafeInteger(hour + contractActionHours + contractLimits.hours[1])
  )
    return [];

  const originId = state.location;
  const rotation = Math.floor(hour / offerRotationHours);
  let seed = hashSeed(JSON.stringify([state.world.seed, originId, rotation]));
  function draw(size: number) {
    const roll = randomStep(seed);
    seed = roll.next;
    return Math.floor(roll.value * size);
  }

  const destinations = getRegionalPorts(state).filter(
    ({ id }) =>
      id !== originId && getRegionPassageBlockReason(state, id) === null,
  );
  const goods = [...cargoes];
  const seaPassage = getTravelCost(state);

  return Array.from({ length: Math.min(2, destinations.length) }, () => {
    const [destination] = destinations.splice(draw(destinations.length), 1);
    const [cargo] = goods.splice(draw(goods.length), 1);
    const passage =
      getCaravanForecast(state, destination.id)?.cost ?? seaPassage;
    return {
      id: portContractId(originId, destination.id, hour),
      cargo,
      originId,
      destinationId: destination.id,
      hours: passage.hours + 18 + draw(7),
      deposit: 4 + draw(5),
      coins: passage.coins + 12 + draw(9),
      reputation: 3 + draw(4),
    };
  });
}

function contractCannotFinish(
  state: GameState,
  active: ActivePortContract,
  travelHours = 0,
): boolean {
  return (
    portClock(state.day, state.hour) + travelHours + contractActionHours >
    active.dueAt
  );
}

export function getRouteDeliveryStatus(
  state: GameState,
  destinationId: string,
  passageHours: number,
): "possible" | "late" | null {
  const active = getActiveContract(state);
  if (!active || active.contract.destinationId !== destinationId) return null;
  return contractCannotFinish(state, active, passageHours)
    ? "late"
    : "possible";
}

export function getContractBlockReason(
  state: GameState,
  action: "accept" | "deliver" | "abandon",
  contractId?: string,
): string | null {
  if (state.pendingEvent)
    return "Prenez d’abord une décision sur l’événement en cours.";
  const active = getActiveContract(state);
  if (action === "accept") {
    if (active) return "Terminez ou abandonnez d’abord le contrat en cours.";
    const offer = getPortContracts(state).find(({ id }) => id === contractId);
    if (!offer) return "Cette offre n’est plus disponible au port.";
    return state.stats.coins < offer.deposit
      ? "Pièces insuffisantes pour verser le dépôt."
      : null;
  }
  if (!active) return "Aucun contrat en cours.";
  if (action === "abandon") return null;
  if (contractCannotFinish(state, active))
    return "Le délai ne permet plus la remise. Abandonnez le contrat pour libérer la cargaison.";
  if (state.location !== active.contract.destinationId)
    return "Rejoignez le port de destination pour remettre la cargaison.";
  return null;
}

export function takeContract(state: GameState, id: string): GameState {
  if (getContractBlockReason(state, "accept", id)) return state;
  const contract = getPortContracts(state).find((offer) => offer.id === id);
  const destination = state.islands.find(
    (island) => island.id === contract?.destinationId,
  );
  if (!contract || !destination) return state;

  const dueAt =
    portClock(state.day, state.hour) + contractActionHours + contract.hours;
  return advanceTurn(
    {
      ...state,
      contractBook: {
        active: { contract, dueAt },
        completed: getCompletedContracts(state),
      },
    },
    { ...paperworkCost, coins: contract.deposit },
    {},
    "Contrat accepté",
    `Vous embarquez la cargaison « ${contract.cargo} » pour ${destination.name}. Le dépôt vous sera rendu à la livraison.`,
  );
}

export function deliverContract(state: GameState): GameState {
  const active = getActiveContract(state);
  if (!active || getContractBlockReason(state, "deliver")) return state;
  const { contract } = active;

  return advanceTurn(
    awardCareerPractice(
      {
        ...state,
        contractBook: {
          active: null,
          completed: getCompletedContracts(state) + 1,
        },
      },
      "contract-delivery",
    ),
    paperworkCost,
    {
      coins: contract.coins + contract.deposit,
      reputation: contract.reputation,
    },
    "Contrat livré",
    `Le port réceptionne la cargaison « ${contract.cargo} ». Le fret est payé et le dépôt vous est rendu.`,
  );
}

export function abandonContract(state: GameState): GameState {
  const active = getActiveContract(state);
  if (!active || getContractBlockReason(state, "abandon")) return state;
  const { contract } = active;

  return advanceTurn(
    {
      ...state,
      contractBook: { active: null, completed: getCompletedContracts(state) },
    },
    paperworkCost,
    {},
    "Contrat abandonné",
    `Le port annule la livraison « ${contract.cargo} ». Le dépôt de ${contract.deposit} pièces est perdu.`,
  );
}
