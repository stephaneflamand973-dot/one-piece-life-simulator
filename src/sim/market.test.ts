import { describe, expect, it } from "vitest";
import {
  getCargoLoad,
  getMarketBlockReason,
  getMarketQuotes,
  getTravelCost,
  isGameState,
  marketCapacity,
  performActivity,
  resolveEvent,
  startGame,
  tradeMarket,
  travel,
  type Character,
  type MarketGoodId,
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

describe("commerce de cargaison", () => {
  it("affiche des cours déterministes distincts par port, sans spéculation instantanée", () => {
    const start = initial();
    const [salt] = getMarketQuotes(start);
    expect(salt).toEqual({
      id: "salt",
      name: "Sel fumé",
      buy: 7,
      sell: 5,
      quantity: 0,
    });
    for (const { id } of start.islands) {
      const quotes = getMarketQuotes(start, id);
      expect(quotes).toHaveLength(4);
      expect(quotes.every(({ buy, sell }) => buy > sell)).toBe(true);
      expect(
        getMarketQuotes({ ...start, day: 70, hour: 21, random: 0 }, id),
      ).toEqual(quotes);
      expect(getMarketQuotes(initial(), id)).toEqual(quotes);
    }
    expect(getMarketQuotes(start, "inconnu")).toEqual([]);
    expect(getMarketQuotes(start, "relais-souffle")[0].sell).toBe(16);
  });

  it("garantit un bénéfice sur au moins une traversée pour trois unités de la spécialité", () => {
    for (const seed of ["AUBE-271", "atlas-52", "récifs", "42", "🧭"]) {
      const start = startGame(
        {
          ...world,
          seed,
          climate: "harsh",
          difficulty: "survival",
          pace: "fast",
        },
        character,
      );
      const cheapest = getMarketQuotes(start).reduce((a, b) =>
        a.buy < b.buy ? a : b,
      );
      const fare = getTravelCost(start).coins;
      expect(3 * cheapest.buy + fare).toBeLessThanOrEqual(start.stats.coins);
      expect(
        start.islands
          .slice(1)
          .some(({ id }) =>
            getMarketQuotes(start, id).some(
              (quote) =>
                quote.id === cheapest.id &&
                3 * (quote.sell - cheapest.buy) > fare,
            ),
          ),
      ).toBe(true);
    }
  });

  it("transporte la cargaison entre ports, conserve les quantités et paie le prix exact", () => {
    const start = initial();
    const loaded = tradeMarket(start, "buy", "salt", 3);
    expect(loaded.stats.coins).toBe(23);
    expect(loaded.stats.energy).toBe(start.stats.energy);
    expect(loaded.random).toBe(start.random);
    expect(loaded.hour).toBe(9);
    expect(loaded.journal[0]).toMatchObject({
      title: "Achat au marché",
      hour: 9,
    });
    expect(getCargoLoad(loaded)).toBe(3);
    expect(getCargoLoad(start)).toBe(0);
    expect(getMarketQuotes(loaded, "relais-souffle")[0].quantity).toBe(3);

    const departed = travel(loaded, "relais-souffle");
    const arrived = departed.pendingEvent
      ? resolveEvent(departed, departed.pendingEvent.choices[1].id)
      : departed;
    expect(getCargoLoad(arrived)).toBe(3);
    expect(isGameState(JSON.parse(JSON.stringify(arrived)))).toBe(true);
    const sold = tradeMarket(arrived, "sell", "salt", 3);
    expect(sold.stats.coins).toBe(61);
    expect(sold.stats.energy).toBe(arrived.stats.energy);
    expect(sold.random).toBe(arrived.random);
    expect(sold.hour).toBe(arrived.hour + 1);
    expect(sold.journal[0].title).toBe("Vente au marché");
    expect(getCargoLoad(sold)).toBe(0);
    expect(getCargoLoad(arrived)).toBe(3);
    expect(sold.marketCargo).toEqual({});
    expect(isGameState(sold)).toBe(true);
  });

  it("contrôle la quantité, la cale, l'argent disponible et le plafond du porte-monnaie", () => {
    const start = initial();
    for (const quantity of [0, -1, 0.5, 13, Infinity, NaN]) {
      expect(getMarketBlockReason(start, "buy", "salt", quantity)).toMatch(
        /quantité entière/,
      );
      expect(tradeMarket(start, "buy", "salt", quantity)).toBe(start);
    }
    expect(
      getMarketBlockReason(start, "buy", "inconnu" as MarketGoodId, 1),
    ).toMatch(/marché du port/);
    expect(getMarketBlockReason(start, "sell", "salt", 1)).toMatch(
      /transportez/,
    );
    expect(getMarketBlockReason(start, "buy", "ore", 12)).toMatch(
      /insuffisantes/,
    );

    const ample = { ...start, stats: { ...start.stats, coins: 1_000 } };
    const loaded = tradeMarket(ample, "buy", "salt", marketCapacity);
    expect(getCargoLoad(loaded)).toBe(marketCapacity);
    expect(getMarketBlockReason(loaded, "buy", "tea", 1)).toMatch(/cale/);
    expect(tradeMarket(loaded, "buy", "tea", 1)).toBe(loaded);

    const fullWallet = {
      ...loaded,
      stats: { ...loaded.stats, coins: 999_996 },
    };
    expect(getMarketBlockReason(fullWallet, "sell", "salt", 1)).toMatch(
      /bourse/,
    );
    expect(tradeMarket(fullWallet, "sell", "salt", 1)).toBe(fullWallet);
    const nearlyFullWallet = {
      ...fullWallet,
      stats: { ...fullWallet.stats, coins: 999_995 },
    };
    expect(tradeMarket(nearlyFullWallet, "sell", "salt", 1).stats.coins).toBe(
      1_000_000,
    );
  });

  it("attend le choix d’événement et conserve l’activité de provisions", () => {
    const start = initial();
    const loaded = tradeMarket(start, "buy", "salt", 1);
    const encounter = performActivity(loaded, "explore");
    for (const action of ["buy", "sell"] as const) {
      expect(getMarketBlockReason(encounter, action, "salt", 1)).toMatch(
        /événement/,
      );
      expect(tradeMarket(encounter, action, "salt", 1)).toBe(encounter);
    }

    const supplied = performActivity(loaded, "trade");
    expect(supplied.stats.coins).toBe(loaded.stats.coins - 12);
    expect(supplied.stats.health).toBeGreaterThan(loaded.stats.health);
    expect(supplied.marketCargo).toEqual({ salt: 1 });
  });

  it("rejette les cargaisons incohérentes et accepte les anciennes sauvegardes", () => {
    const start = initial();
    expect(start.marketCargo).toBeUndefined();
    expect(isGameState(start)).toBe(true);
    for (const cargo of [
      null,
      [],
      { salt: 0 },
      { salt: -1 },
      { salt: 13 },
      { tea: "3" },
      { canvas: 0.5 },
      { canvas: 6, salt: 7 },
      { gold: 1 },
      JSON.parse('{"__proto__":1}'),
    ]) {
      expect(isGameState({ ...start, marketCargo: cargo })).toBe(false);
    }
    expect(isGameState({ ...start, marketCargo: { salt: 3, ore: 9 } })).toBe(
      true,
    );
  });
});
