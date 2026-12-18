export interface WorldConfig {
  seed: string;
  climate: "temperate" | "tropical" | "harsh";
  difficulty: "story" | "balanced" | "survival";
  pace: "slow" | "normal" | "fast";
}

export interface Character {
  name: string;
  age: number;
  pronouns: string;
  origin: string;
  career: string;
  temperament: string;
  ambition: string;
  appearance: string;
}

export interface Stats {
  health: number;
  energy: number;
  morale: number;
  skill: number;
  reputation: number;
  coins: number;
}

export interface Island {
  id: string;
  name: string;
  description: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  text: string;
  day: number;
  hour: number;
}

export type ActivityId = "work" | "train" | "explore" | "rest" | "trade";
export type EventId =
  | "wreck"
  | "surveyor"
  | "festival"
  | "squall"
  | "marine-patrol"
  | "sky-beacon"
  | "sky-pontoons"
  | "sky-market"
  | "desert-jar"
  | "desert-markers"
  | "desert-banquet"
  | "drum-trail"
  | "drum-stove"
  | "drum-mail"
  | "garden-ravine"
  | "garden-tracks"
  | "garden-camp"
  | "water-seven-laguna"
  | "water-seven-train"
  | "water-seven-yagara";

interface PendingActivity {
  title: string;
  text: string;
  choices: { id: string; label: string }[];
}

export interface NarrativeEvent extends PendingActivity {
  id: EventId;
}

export interface PendingDuel extends PendingActivity {
  id: "training-duel";
  round: number;
  playerScore: number;
  rivalScore: number;
}

export type PendingEvent = NarrativeEvent | PendingDuel;

export interface PortContract {
  id: string;
  cargo: string;
  originId: string;
  destinationId: string;
  hours: number;
  deposit: number;
  coins: number;
  reputation: number;
}

export interface ActivePortContract {
  contract: PortContract;
  dueAt: number;
}

export interface ContractBook {
  active: ActivePortContract | null;
  completed: number;
}

export type MarketGoodId = "salt" | "canvas" | "tea" | "ore";

export interface MarketQuote {
  id: MarketGoodId;
  name: string;
  buy: number;
  sell: number;
  quantity: number;
}

export type MarketCargo = Partial<Record<MarketGoodId, number>>;

export interface PortRelation {
  trust: number;
  lastHelpDay: number;
  lastServiceDay?: number;
}

export type GiftId = "winds" | "spring" | "echo";

export interface GiftState {
  id: GiftId;
  attunedDay: number;
  usedOnDay?: number;
}

export type FruitId = "lien" | "pelage" | "brume";
export type HakiLevel = 1 | 2;

export interface PowerState {
  fruit?: FruitId;
  haki?: { level: HakiLevel; lastTrainingDay: number };
}

export interface PiracyState {
  crewName: string;
  shipName: string;
  recruited: string[];
  bounty: number;
  expeditions: number;
  lastExpeditionDay?: number;
}

export type AlabastaRoute = "oases" | "relays";
export type JayaClue = "currents" | "witnesses";
export type WaterSevenRefit = "hull" | "rigging";

export interface GrandLineState {
  logReadyAt: number;
  littleGardenReadyAt?: number;
  drumCharted?: true;
  nanohanaCharted?: true;
  alabastaRoute?: AlabastaRoute;
  jayaCharted?: true;
  jayaClues?: Partial<Record<JayaClue, true>>;
  skyPrepared?: true;
  skySurveyed?: true;
  waterSevenCharted?: true;
  waterSevenRefit?: WaterSevenRefit;
}

export interface GameState {
  world: WorldConfig;
  character: Character;
  day: number;
  hour: number;
  stats: Stats;
  location: string;
  islands: Island[];
  visited: string[];
  journal: JournalEntry[];
  pendingEvent: PendingEvent | null;
  random: number;
  turn: number;
  contractBook?: ContractBook;
  marketCargo?: MarketCargo;
  careerPractice?: number;
  portRelations?: Partial<Record<string, PortRelation>>;
  lastDuelDay?: number;
  gift?: GiftState;
  powers?: PowerState;
  piracy?: PiracyState;
  grandLine?: GrandLineState;
}

export interface ActionCost {
  hours: number;
  energy: number;
  coins: number;
}

export interface ActivityForecastEffect {
  stat: keyof Stats;
  min: number;
  max: number;
}

export interface ActivityForecast {
  /** Net changes when the activity is available, before any event choice. */
  effects: ActivityForecastEffect[];
  /** Probability of an event on completion, between 0 and 1. */
  eventChance: number;
}

export const statNames = {
  health: "santé",
  energy: "énergie",
  morale: "moral",
  skill: "savoir-faire",
  reputation: "réputation",
  coins: "pièces",
} as const satisfies Record<keyof Stats, string>;

export const maxJournalEntries = 60;
export const maxCoins = 1_000_000;
