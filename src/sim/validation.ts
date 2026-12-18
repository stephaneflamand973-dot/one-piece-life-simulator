import { maxCareerPractice } from "./careers";
import { contactServiceThreshold, maxContactTrust } from "./contacts";
import {
  alubarna,
  drumIsland,
  events,
  islands,
  jaya,
  littleGarden,
  loguetown,
  nanohana,
  skypiea,
  startingIsland,
  twinCape,
  waterSeven,
  whiskyPeak,
} from "./content";
import {
  contractActionHours,
  contractLimits,
  portContractId,
} from "./contracts";
import { duelDefinition, duelRounds } from "./duels";
import { isGiftId, requiredGiftDiscoveries } from "./gifts";
import {
  areGrandLineNeighbors,
  grandLinePortIds,
  isGrandLinePort,
  logPoseCalibrationHours,
} from "./grand-line";
import { isMarketGoodId, marketCapacity } from "./market";
import { maxCoins, maxJournalEntries, statNames } from "./model";
import type {
  Character,
  GameState,
  Island,
  JournalEntry,
  PendingEvent,
} from "./model";
import { littleGardenCalibrationHours } from "./paradise";
import {
  isPirateCareer,
  matchesPirateBounty,
  maxPirateBounty,
  normalizePirateName,
  pirateNoticeBounty,
} from "./piracy";
import { isFruitId } from "./powers";
import { portClock } from "./turn";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function integer(
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

function text(value: unknown, max: number, required = true): value is string {
  return (
    typeof value === "string" &&
    value.length <= max &&
    (!required || value.trim().length > 0)
  );
}

function choice(value: unknown, options: readonly string[]): boolean {
  return typeof value === "string" && options.includes(value);
}

function world(value: unknown): boolean {
  return (
    record(value) &&
    text(value.seed, 120) &&
    choice(value.climate, ["temperate", "tropical", "harsh"]) &&
    choice(value.difficulty, ["story", "balanced", "survival"]) &&
    choice(value.pace, ["slow", "normal", "fast"])
  );
}

function character(value: unknown): value is Character {
  return (
    record(value) &&
    text(value.name, 64) &&
    integer(value.age, 0, 150) &&
    [
      "pronouns",
      "origin",
      "career",
      "temperament",
      "ambition",
      "appearance",
    ].every((key) => text(value[key], 240, false))
  );
}

function stats(value: unknown): boolean {
  return (
    record(value) &&
    Object.keys(statNames).every((key) =>
      integer(value[key], 0, key === "coins" ? maxCoins : 100),
    )
  );
}

const islandIds = new Set([
  startingIsland.id,
  loguetown.id,
  ...grandLinePortIds,
  ...islands.map(({ id }) => id),
]);

function island(value: unknown): value is Island {
  return (
    record(value) &&
    typeof value.id === "string" &&
    islandIds.has(value.id) &&
    text(value.name, 80) &&
    text(value.description, 400)
  );
}

function entry(value: unknown): value is JournalEntry {
  return (
    record(value) &&
    text(value.id, 40) &&
    text(value.title, 160) &&
    text(value.text, 700) &&
    integer(value.day, 1) &&
    integer(value.hour, 0, 23)
  );
}

function pending(
  value: unknown,
  lastDuelDay: unknown,
  day: number,
  turn: number,
): value is PendingEvent | null {
  if (
    lastDuelDay !== undefined &&
    (!integer(lastDuelDay, 1, day) || turn === 0)
  )
    return false;
  if (value === null) return true;
  if (!record(value) || typeof value.id !== "string") return false;

  const definition =
    value.id === duelDefinition.id
      ? duelDefinition
      : Object.hasOwn(events, value.id)
        ? events[value.id as keyof typeof events]
        : null;
  if (!definition) return false;
  if (definition === duelDefinition) {
    const { round, playerScore, rivalScore } = value;
    if (
      !integer(lastDuelDay, Math.max(1, day - 1), day) ||
      !integer(round, 1, Math.min(duelRounds, turn)) ||
      !integer(playerScore, 0, round - 1) ||
      !integer(rivalScore, 0, round - 1) ||
      playerScore + rivalScore >= round
    )
      return false;
  }
  return (
    value.title === definition.title &&
    value.text === definition.text &&
    Array.isArray(value.choices) &&
    value.choices.length === definition.choices.length &&
    value.choices.every((item: unknown, index) => {
      const expected = definition.choices[index];
      return (
        record(item) && item.id === expected.id && item.label === expected.label
      );
    })
  );
}

function journal(
  value: unknown,
  turn: number,
  day: number,
  hour: number,
): boolean {
  if (
    !Array.isArray(value) ||
    value.length !== Math.min(turn + 1, maxJournalEntries)
  )
    return false;
  if (!value.every(entry)) return false;
  if (value[0].day !== day || value[0].hour !== hour) return false;

  return value.every((current, index) => {
    const expectedTurn = turn - index;
    if (expectedTurn === 0)
      return (
        current.id === "arrival" && current.day === 1 && current.hour === 8
      );
    if (current.id !== `turn-${expectedTurn}`) return false;
    const newer = value[index - 1];
    return (
      !newer ||
      current.day < newer.day ||
      (current.day === newer.day && current.hour <= newer.hour)
    );
  });
}

function contracts(
  value: unknown,
  islands: ReadonlySet<string>,
  visited: readonly string[],
  location: string,
  turn: number,
  hour: number,
): boolean {
  if (value === undefined) return true;
  if (!record(value) || !integer(value.completed, 0, Math.floor(turn / 2)))
    return false;
  if (value.active === null) return true;
  if (location === skypiea.id) return false;
  if (value.completed * 2 >= turn || !record(value.active)) return false;

  const { contract, dueAt } = value.active;
  if (!record(contract) || !integer(dueAt, 0)) return false;
  const { hours, originId, destinationId } = contract;
  if (
    !integer(hours, ...contractLimits.hours) ||
    !integer(contract.deposit, ...contractLimits.deposit) ||
    !integer(contract.coins, ...contractLimits.coins) ||
    !integer(contract.reputation, ...contractLimits.reputation) ||
    !text(contract.cargo, 80) ||
    typeof originId !== "string" ||
    !visited.includes(originId) ||
    typeof destinationId !== "string" ||
    !islands.has(destinationId) ||
    destinationId === originId ||
    isGrandLinePort(originId) !== isGrandLinePort(location) ||
    isGrandLinePort(destinationId) !== isGrandLinePort(location) ||
    (isGrandLinePort(originId) &&
      !areGrandLineNeighbors(originId, destinationId))
  ) {
    return false;
  }

  const signedAt = dueAt - hours;
  return (
    signedAt >= 8 + contractActionHours &&
    signedAt <= hour &&
    contract.id ===
      portContractId(originId, destinationId, signedAt - contractActionHours)
  );
}

function regionalMap(
  value: unknown,
  chart: readonly Island[],
  visited: readonly string[],
  location: string,
  hour: number,
  turn: number,
): boolean {
  if (value !== undefined && !record(value)) return false;
  const littleGardenCharted = value?.littleGardenReadyAt !== undefined;
  const drumCharted = value?.drumCharted === true;
  const nanohanaCharted = value?.nanohanaCharted === true;
  const alabastaPrepared =
    value?.alabastaRoute === "oases" || value?.alabastaRoute === "relays";
  const jayaCharted = value?.jayaCharted === true;
  const skyPrepared = value?.skyPrepared === true;
  const skySurveyed = value?.skySurveyed === true;
  const skyDiscovered = visited.includes(skypiea.id);
  const waterSevenCharted = value?.waterSevenCharted === true;
  const waterSevenDiscovered = visited.includes(waterSeven.id);
  const waterSevenRefitted = value?.waterSevenRefit !== undefined;
  const clues = value?.jayaClues;
  let jayaStudies = 0;
  if (clues !== undefined) {
    if (!jayaCharted || !visited.includes(jaya.id) || !record(clues))
      return false;
    const observations = Object.entries(clues);
    if (
      observations.length === 0 ||
      observations.some(
        ([id, recorded]) =>
          (id !== "currents" && id !== "witnesses") || recorded !== true,
      )
    )
      return false;
    jayaStudies = observations.length;
  }
  if (
    (value?.skyPrepared !== undefined && (!skyPrepared || jayaStudies !== 2)) ||
    (skyDiscovered && !skyPrepared) ||
    (value?.skySurveyed !== undefined && (!skySurveyed || !skyDiscovered)) ||
    (value?.waterSevenCharted !== undefined &&
      (!waterSevenCharted || !skySurveyed)) ||
    (waterSevenDiscovered && !waterSevenCharted) ||
    (waterSevenRefitted &&
      (!waterSevenDiscovered ||
        !choice(value?.waterSevenRefit, ["hull", "rigging"])))
  )
    return false;
  const additionalPorts =
    Number(littleGardenCharted) +
    Number(drumCharted) +
    Number(nanohanaCharted) +
    Number(alabastaPrepared) +
    Number(jayaCharted) +
    Number(waterSevenCharted);
  const regionalPorts =
    value === undefined ? 0 : 2 + additionalPorts + Number(skyDiscovered);
  const eastBlue = chart.slice(0, chart.length - regionalPorts);
  if (
    (eastBlue.length !== 5 && eastBlue.length !== 6) ||
    eastBlue.some(({ id }) => isGrandLinePort(id))
  )
    return false;
  if (
    eastBlue.length === 6 &&
    (eastBlue.at(-1)?.id !== loguetown.id ||
      visited.length < 2 ||
      turn < visited.length)
  )
    return false;
  if (value === undefined) return true;

  const firstGrandLinePort = visited.findIndex(isGrandLinePort);
  const passageOrigin = visited.indexOf(loguetown.id);
  const minimumTurns =
    visited.length -
    1 +
    Number(eastBlue.length === 6) +
    additionalPorts +
    jayaStudies +
    Number(skyPrepared) +
    Number(skySurveyed) +
    Number(waterSevenRefitted);
  if (
    !integer(
      value.logReadyAt,
      8 + logPoseCalibrationHours,
      hour + logPoseCalibrationHours,
    ) ||
    !isGrandLinePort(location) ||
    !chart
      .slice(eastBlue.length)
      .every(({ id }, index) => id === grandLinePortIds[index]) ||
    passageOrigin < 1 ||
    passageOrigin >= firstGrandLinePort ||
    visited[firstGrandLinePort] !== twinCape.id ||
    !visited
      .slice(firstGrandLinePort)
      .every((id, index) => id === grandLinePortIds[index]) ||
    turn < minimumTurns ||
    (visited.includes(whiskyPeak.id) && hour < value.logReadyAt)
  )
    return false;

  if (
    littleGardenCharted &&
    (!visited.includes(whiskyPeak.id) ||
      !integer(
        value.littleGardenReadyAt,
        value.logReadyAt + 1 + littleGardenCalibrationHours,
        hour + littleGardenCalibrationHours,
      ) ||
      (visited.includes(littleGarden.id) && hour < value.littleGardenReadyAt))
  )
    return false;

  return (
    (value.drumCharted === undefined ||
      (drumCharted &&
        littleGardenCharted &&
        visited.includes(littleGarden.id))) &&
    (value.nanohanaCharted === undefined ||
      (nanohanaCharted && drumCharted && visited.includes(drumIsland.id))) &&
    (value.alabastaRoute === undefined ||
      (alabastaPrepared && nanohanaCharted && visited.includes(nanohana.id))) &&
    (value.jayaCharted === undefined ||
      (jayaCharted && alabastaPrepared && visited.includes(alubarna.id)))
  );
}

function marketCargo(value: unknown): boolean {
  if (value === undefined) return true;
  if (!record(value)) return false;
  let load = 0;
  for (const [id, quantity] of Object.entries(value)) {
    if (!isMarketGoodId(id) || !integer(quantity, 1, marketCapacity))
      return false;
    load += quantity;
  }
  return load <= marketCapacity;
}

function portRelations(
  value: unknown,
  visited: readonly string[],
  day: number,
  turn: number,
): boolean {
  if (value === undefined) return true;
  if (!record(value)) return false;
  let minimumTurns = 0;
  for (const [id, relation] of Object.entries(value)) {
    if (!visited.includes(id) || !record(relation)) return false;
    const { trust, lastHelpDay, lastServiceDay } = relation;
    if (
      !integer(trust, 1, maxContactTrust) ||
      !integer(lastHelpDay, trust, day)
    )
      return false;
    minimumTurns += trust;
    if (lastServiceDay !== undefined) {
      if (
        trust < contactServiceThreshold ||
        !integer(lastServiceDay, contactServiceThreshold, day)
      )
        return false;
      minimumTurns += 1;
    }
  }
  return minimumTurns <= turn;
}

function gift(
  value: unknown,
  discoveries: number,
  day: number,
  turn: number,
): boolean {
  if (value === undefined) return true;
  return (
    discoveries >= requiredGiftDiscoveries &&
    turn >= discoveries &&
    record(value) &&
    isGiftId(value.id) &&
    integer(value.attunedDay, 1, day) &&
    (value.usedOnDay === undefined ||
      (turn >= 3 && integer(value.usedOnDay, 1, day)))
  );
}

function powerTurns(
  value: unknown,
  visited: readonly string[],
  day: number,
): number | undefined {
  if (value === undefined) return 0;
  if (!record(value)) return undefined;
  const { fruit, haki } = value;
  if (
    fruit !== undefined &&
    (!isFruitId(fruit) || !visited.includes(waterSeven.id))
  )
    return undefined;
  const fruitTurns = Number(fruit !== undefined);
  if (haki === undefined) return fruitTurns;
  if (
    !record(haki) ||
    (haki.level !== 1 && haki.level !== 2) ||
    !integer(haki.lastTrainingDay, haki.level, day) ||
    !visited.includes(twinCape.id)
  )
    return undefined;
  return fruitTurns + haki.level;
}

function piracy(
  value: unknown,
  career: string,
  visited: readonly string[],
  day: number,
  turn: number,
  pendingEvent: PendingEvent | null,
): boolean {
  const marinePatrol = pendingEvent?.id === "marine-patrol";
  if (value === undefined) return !marinePatrol;
  if (!isPirateCareer(career) || !record(value)) return false;

  const {
    crewName,
    shipName,
    recruited,
    bounty,
    expeditions,
    lastExpeditionDay,
  } = value;
  return (
    typeof crewName === "string" &&
    normalizePirateName(crewName) === crewName &&
    typeof shipName === "string" &&
    normalizePirateName(shipName) === shipName &&
    Array.isArray(recruited) &&
    recruited.length <= visited.length &&
    new Set(recruited).size === recruited.length &&
    recruited.every(
      (id: unknown) => typeof id === "string" && visited.includes(id),
    ) &&
    integer(bounty, 0, maxPirateBounty) &&
    (!marinePatrol || bounty >= pirateNoticeBounty) &&
    integer(
      expeditions,
      0,
      Math.min(day, turn - visited.length - recruited.length),
    ) &&
    matchesPirateBounty(bounty, expeditions) &&
    (expeditions === 0
      ? lastExpeditionDay === undefined
      : integer(lastExpeditionDay, expeditions, day))
  );
}

export function isGameState(value: unknown): value is GameState {
  if (
    !record(value) ||
    !world(value.world) ||
    !character(value.character) ||
    !stats(value.stats) ||
    !marketCargo(value.marketCargo) ||
    (value.careerPractice !== undefined &&
      !integer(value.careerPractice, 1, maxCareerPractice))
  )
    return false;

  if (
    !integer(value.day, 1) ||
    !integer(value.hour, 0, 23) ||
    !integer(value.random, 0, 0xffffffff) ||
    !integer(value.turn, 0) ||
    value.turn > (value.day - 1) * 24 + value.hour - 8 ||
    !journal(value.journal, value.turn, value.day, value.hour) ||
    !pending(value.pendingEvent, value.lastDuelDay, value.day, value.turn)
  ) {
    return false;
  }

  if (
    !Array.isArray(value.islands) ||
    value.islands.length < 5 ||
    value.islands.length > 6 + grandLinePortIds.length ||
    !value.islands.every(island)
  )
    return false;
  const ids = new Set(value.islands.map(({ id }) => id));
  if (
    ids.size !== value.islands.length ||
    value.islands[0].id !== startingIsland.id
  )
    return false;

  if (!(
    typeof value.location === "string" &&
    Array.isArray(value.visited) &&
    value.visited[0] === startingIsland.id &&
    value.visited.includes(value.location) &&
    new Set(value.visited).size === value.visited.length &&
    value.visited.every((id: unknown) => typeof id === "string" && ids.has(id))
  ))
    return false;
  const hour = portClock(value.day, value.hour);
  const learnedTurns = powerTurns(value.powers, value.visited, value.day);
  return (
    learnedTurns !== undefined &&
    regionalMap(
      value.grandLine,
      value.islands,
      value.visited,
      value.location,
      hour,
      value.turn - learnedTurns,
    ) &&
    gift(value.gift, value.visited.length, value.day, value.turn) &&
    portRelations(value.portRelations, value.visited, value.day, value.turn) &&
    piracy(
      value.piracy,
      value.character.career,
      value.visited,
      value.day,
      value.turn,
      value.pendingEvent,
    ) &&
    contracts(
      value.contractBook,
      ids,
      value.visited,
      value.location,
      value.turn,
      hour,
    )
  );
}
