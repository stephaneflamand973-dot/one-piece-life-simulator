import { awardCareerPractice } from "./careers";
import { waterSeven } from "./content";
import { maxCoins } from "./model";
import type { GameState, MarketGoodId, MarketQuote } from "./model";
import { hashSeed } from "./random";
import { advanceTurn } from "./turn";

const marketGoods: Record<MarketGoodId, string> = {
  salt: "Sel fumé",
  canvas: "Toile de voilerie",
  tea: "Thé des coteaux",
  ore: "Minerai d’étain",
};
const goodIds = Object.keys(marketGoods) as MarketGoodId[];
const spread = 2;
export const marketCapacity = 12;

type MarketAction = "buy" | "sell";

export function isMarketGoodId(id: string): id is MarketGoodId {
  return Object.hasOwn(marketGoods, id);
}

export function getCargoLoad(state: GameState): number {
  return goodIds.reduce(
    (total, id) => total + (state.marketCargo?.[id] ?? 0),
    0,
  );
}

export function getMarketQuotes(
  state: GameState,
  islandId = state.location,
): MarketQuote[] {
  const portIndex = state.islands.findIndex(({ id }) => id === islandId);
  if (portIndex === -1) return [];
  const { seed } = state.world;
  const specialtyOffset =
    hashSeed(JSON.stringify([seed, "market-specialty"])) % goodIds.length;
  const specialty =
    islandId === waterSeven.id
      ? "canvas"
      : goodIds[(specialtyOffset + portIndex) % goodIds.length];

  return goodIds.map((id) => {
    const variation = hashSeed(JSON.stringify([seed, islandId, id])) % 3;
    const buy = (id === specialty ? 5 : 16) + variation;
    return {
      id,
      name: marketGoods[id],
      buy,
      sell: buy - spread,
      quantity: state.marketCargo?.[id] ?? 0,
    };
  });
}

function marketOrder(
  state: GameState,
  action: MarketAction,
  goodId: MarketGoodId,
  quantity: number,
): { reason: string } | { quote: MarketQuote; total: number } {
  if (state.pendingEvent) {
    return { reason: "Prenez d’abord une décision sur l’événement en cours." };
  }
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > marketCapacity
  ) {
    return {
      reason: `Choisissez une quantité entière de 1 à ${marketCapacity}.`,
    };
  }
  const quote = getMarketQuotes(state).find(({ id }) => id === goodId);
  if (!quote)
    return { reason: "Cet article ne figure pas sur le marché du port." };

  const total = quantity * quote[action];
  if (action === "buy") {
    if (getCargoLoad(state) + quantity > marketCapacity) {
      return { reason: "La cale ne peut pas contenir cette quantité." };
    }
    if (state.stats.coins < total) {
      return { reason: "Pièces insuffisantes pour cet achat." };
    }
  } else {
    if (quantity > quote.quantity) {
      return { reason: "Vous ne transportez pas cette quantité." };
    }
    if (state.stats.coins + total > maxCoins) {
      return {
        reason: "Votre bourse ne peut pas contenir le montant de la vente.",
      };
    }
  }

  return { quote, total };
}

export function getMarketBlockReason(
  state: GameState,
  action: MarketAction,
  goodId: MarketGoodId,
  quantity: number,
): string | null {
  const order = marketOrder(state, action, goodId, quantity);
  return "reason" in order ? order.reason : null;
}

export function tradeMarket(
  state: GameState,
  action: MarketAction,
  goodId: MarketGoodId,
  quantity: number,
): GameState {
  const order = marketOrder(state, action, goodId, quantity);
  if ("reason" in order) return state;

  const { quote, total } = order;
  const purchase = action === "buy";
  const marketCargo = { ...state.marketCargo };
  const quantityInHold = quote.quantity + (purchase ? quantity : -quantity);
  if (quantityInHold === 0) delete marketCargo[goodId];
  else marketCargo[goodId] = quantityInHold;

  const next = { ...state, marketCargo };
  return advanceTurn(
    purchase ? next : awardCareerPractice(next, "market-sale"),
    { hours: 1, energy: 0, coins: purchase ? total : 0 },
    { coins: purchase ? 0 : total },
    purchase ? "Achat au marché" : "Vente au marché",
    `Vous ${purchase ? "chargez" : "vendez"} ${quantity} × ${quote.name} à ${quote[action]} pièces l’unité.`,
  );
}
