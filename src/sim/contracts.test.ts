import { describe, expect, it } from "vitest";
import { getRouteDeliveryStatus } from "./contracts";
import { crossReverseMountain } from "./grand-line";
import {
  abandonContract,
  deliverContract,
  getActiveContract,
  getCompletedContracts,
  getContractBlockReason,
  getPortContracts,
  getTravelCost,
  isGameState,
  performActivity,
  resolveEvent,
  startGame,
  takeContract,
  travel,
  type Character,
  type GameState,
  type WorldConfig,
} from ".";

const world: WorldConfig = {
  seed: "AUBE-271",
  climate: "temperate",
  difficulty: "balanced",
  pace: "normal",
};
const character: Character = {
  name: "Namiya Vale",
  age: 21,
  pronouns: "elle",
  origin: "Port-Écume",
  career: "Cartographe",
  temperament: "Curieuse",
  ambition: "Tracer sa propre route",
  appearance: "Un foulard indigo",
};
const initial = () => startGame(world, character);
const clock = ({ day, hour }: GameState) => (day - 1) * 24 + hour;

function settle(state: GameState) {
  return state.pendingEvent
    ? resolveEvent(state, state.pendingEvent.choices[1].id)
    : state;
}

describe("contrats de fret", () => {
  it("affiche deux destinations et cargaisons distinctes, stables dans le même port", () => {
    const first = initial();
    const [one, two] = getPortContracts(first);
    expect([one, two]).toHaveLength(2);
    expect(one.originId).toBe(first.location);
    expect(two.originId).toBe(first.location);
    expect(one.destinationId).not.toBe(two.destinationId);
    expect(one.destinationId).not.toBe(first.location);
    expect(two.destinationId).not.toBe(first.location);
    expect(one.cargo).not.toBe(two.cargo);
    expect(getPortContracts({ ...first, random: 0 })).toEqual([one, two]);
    expect(getPortContracts(performActivity(first, "rest"))).toEqual([
      one,
      two,
    ]);
    expect(getPortContracts({ ...first, day: 3 })).not.toEqual([one, two]);
    expect(
      getPortContracts(startGame({ ...world, seed: "POT-DE-SEL" }, character)),
    ).not.toEqual([one, two]);
  });

  it("dépose une caution, traverse, remet le fret, puis empêche toute remise en double", () => {
    const first = initial();
    const [offer] = getPortContracts(first);
    expect(takeContract(first, "offre invalide")).toBe(first);
    expect(getContractBlockReason(first, "accept", offer.id)).toBeNull();
    expect(offer.coins).toBeGreaterThan(getTravelCost(first).coins);
    const accepted = takeContract(first, offer.id);
    expect(clock(accepted)).toBe(clock(first) + 1);
    expect(accepted.stats.coins).toBe(first.stats.coins - offer.deposit);
    expect(accepted.journal[0].title).toBe("Contrat accepté");
    expect(getActiveContract(accepted)).toEqual({
      contract: offer,
      dueAt: clock(accepted) + offer.hours,
    });
    expect(getPortContracts(accepted)).toEqual([]);
    expect(takeContract(accepted, offer.id)).toBe(accepted);
    expect(deliverContract(accepted)).toBe(accepted);
    expect(getContractBlockReason(accepted, "deliver")).toMatch(/destination/);

    const arrived = settle(travel(accepted, offer.destinationId));
    expect(getContractBlockReason(arrived, "deliver")).toBeNull();
    const delivered = deliverContract(arrived);
    expect(clock(delivered)).toBe(clock(arrived) + 1);
    expect(delivered.stats.coins).toBe(
      arrived.stats.coins + offer.deposit + offer.coins,
    );
    expect(delivered.stats.reputation).toBe(
      arrived.stats.reputation + offer.reputation,
    );
    expect(delivered.journal[0].title).toBe("Contrat livré");
    expect(getCompletedContracts(delivered)).toBe(1);
    expect(getActiveContract(delivered)).toBeNull();
    expect(getPortContracts(delivered)).toHaveLength(2);
    expect(deliverContract(delivered)).toBe(delivered);
    expect(isGameState(delivered)).toBe(true);
    expect(accepted.random).toBe(first.random);
    expect(delivered.random).toBe(arrived.random);
  });

  it("respecte la dernière heure de remise, puis laisse abandonner une livraison expirée", () => {
    const first = initial();
    const [offer] = getPortContracts(first);
    const accepted = takeContract(first, offer.id);
    const dueAt = getActiveContract(accepted)!.dueAt;
    const arrived = settle(travel(accepted, offer.destinationId));
    const setClock = (time: number) => ({
      ...arrived,
      day: Math.floor(time / 24) + 1,
      hour: time % 24,
    });
    const finalHour = setClock(dueAt - 1);
    expect(getContractBlockReason(finalHour, "deliver")).toBeNull();
    expect(clock(deliverContract(finalHour))).toBe(dueAt);

    let expired = arrived;
    while (clock(expired) < dueAt) expired = performActivity(expired, "rest");
    expect(isGameState(expired)).toBe(true);
    expect(getContractBlockReason(setClock(dueAt), "deliver")).toMatch(/délai/);
    expect(getContractBlockReason(expired, "deliver")).toMatch(/délai/);
    expect(deliverContract(expired)).toBe(expired);
    expect(getPortContracts(expired)).toEqual([]);
    const recovered = abandonContract(expired);
    expect(clock(recovered)).toBe(clock(expired) + 1);
    expect(recovered.stats).toEqual(expired.stats);
    expect(getCompletedContracts(recovered)).toBe(0);
    expect(getActiveContract(recovered)).toBeNull();
    expect(getPortContracts(recovered)).toHaveLength(2);
    expect(recovered.journal[0].title).toBe("Contrat abandonné");
    expect(isGameState(recovered)).toBe(true);
    expect(abandonContract(recovered)).toBe(recovered);
  });

  it("inclut l’heure de remise dans la comparaison de deux routes vers le port du fret", () => {
    const first = initial();
    const [offer, other] = getPortContracts(first);
    const accepted = takeContract(first, offer.id);
    const dueAt = getActiveContract(accepted)!.dueAt;
    const departureAt = dueAt - 5;
    const beforeDeadline = {
      ...accepted,
      day: Math.floor(departureAt / 24) + 1,
      hour: departureAt % 24,
    };

    expect(getRouteDeliveryStatus(first, offer.destinationId, 4)).toBeNull();
    expect(getRouteDeliveryStatus(accepted, other.destinationId, 4)).toBeNull();
    expect(getRouteDeliveryStatus(beforeDeadline, offer.destinationId, 4)).toBe(
      "possible",
    );
    expect(getRouteDeliveryStatus(beforeDeadline, offer.destinationId, 5)).toBe(
      "late",
    );
  });

  it("propose seulement le fret de Grand Line après le réglage du Log Pose", () => {
    const pirate = startGame(world, { ...character, career: "Pirate" });
    const loguetown = settle(travel(pirate, "loguetown"));
    const cape = crossReverseMountain(loguetown);
    expect(cape.location).toBe("twin-cape");
    expect(getPortContracts(cape)).toEqual([]);

    const ready = performActivity(cape, "rest");
    const offers = getPortContracts(ready);
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({
      originId: "twin-cape",
      destinationId: "whisky-peak",
    });

    const accepted = takeContract(ready, offers[0].id);
    expect(isGameState(accepted)).toBe(true);
    const arrived = settle(travel(accepted, "whisky-peak"));
    const delivered = deliverContract(arrived);
    expect(getCompletedContracts(delivered)).toBe(1);
    expect(getPortContracts(delivered)).toHaveLength(1);
    expect(getPortContracts(delivered)[0].destinationId).toBe("twin-cape");
  });

  it("bloque une offre hors budget et attend une décision avant la paperasse", () => {
    const first = initial();
    const [offer] = getPortContracts(first);
    const broke = {
      ...first,
      stats: { ...first.stats, coins: offer.deposit - 1 },
    };
    expect(getContractBlockReason(broke, "accept", offer.id)).toMatch(/dépôt/);
    expect(takeContract(broke, offer.id)).toBe(broke);

    const during = performActivity(takeContract(first, offer.id), "explore");
    expect(getContractBlockReason(during, "abandon")).toMatch(/événement/);
    expect(abandonContract(during)).toBe(during);
    expect(getContractBlockReason(settle(during), "abandon")).toBeNull();
  });

  it("valide les anciennes sauvegardes et refuse les données de contrat incohérentes", () => {
    const first = initial();
    expect(isGameState({ ...first })).toBe(true);
    expect(getActiveContract(first)).toBeNull();
    expect(getCompletedContracts(first)).toBe(0);

    const [offer] = getPortContracts(first);
    const accepted = takeContract(first, offer.id);
    expect(isGameState(JSON.parse(JSON.stringify(accepted)))).toBe(true);
    const active = getActiveContract(accepted)!;
    expect(
      isGameState({ ...accepted, contractBook: { active, completed: 1 } }),
    ).toBe(false);
    expect(
      isGameState({
        ...accepted,
        contractBook: {
          active: { ...active, dueAt: active.dueAt + 1 },
          completed: 0,
        },
      }),
    ).toBe(false);
    for (const fields of [
      { destinationId: offer.originId },
      { cargo: "" },
      { id: "invalide" },
      { hours: 2 },
      { coins: 999 },
      { deposit: -2 },
      { reputation: 100 },
    ]) {
      expect(
        isGameState({
          ...accepted,
          contractBook: {
            active: { ...active, contract: { ...offer, ...fields } },
            completed: 0,
          },
        }),
      ).toBe(false);
    }
  });
});
