import { archetypes, fields, validCharacter } from "./creation";
import type { Character, WorldConfig } from "./sim";

export type Stage = 0 | 1 | 2;
export type Mode = "custom" | "archetype" | "random";
export type Locks = Partial<Record<keyof Character, boolean>>;

type Draft = {
  stage: Stage;
  world: WorldConfig;
  character: Character;
  mode: Mode;
  preset: number;
  locks: Locks;
  draw: number;
};

const key = "one-piece.life-simulator.creation.v1";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string | number>(
  value: unknown,
  options: readonly T[],
): value is T {
  return options.some((option) => option === value);
}

function isIndex(value: unknown, length: number): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value < length
  );
}

function readWorld(value: unknown): WorldConfig | null {
  if (
    !record(value) ||
    typeof value.seed !== "string" ||
    value.seed.length > 60 ||
    !isOneOf(value.climate, ["temperate", "tropical", "harsh"]) ||
    !isOneOf(value.difficulty, ["story", "balanced", "survival"]) ||
    !isOneOf(value.pace, ["slow", "normal", "fast"])
  )
    return null;
  const { seed, climate, difficulty, pace } = value;
  return { seed, climate, difficulty, pace };
}

function readCharacter(value: unknown): Character | null {
  if (!record(value)) return null;
  const {
    name,
    age,
    pronouns,
    origin,
    career,
    temperament,
    ambition,
    appearance,
  } = value;
  if (
    typeof name !== "string" ||
    (age !== null && (typeof age !== "number" || !Number.isFinite(age))) ||
    typeof pronouns !== "string" ||
    typeof origin !== "string" ||
    typeof career !== "string" ||
    typeof temperament !== "string" ||
    typeof ambition !== "string" ||
    typeof appearance !== "string"
  )
    return null;
  return {
    name,
    age: age ?? NaN,
    pronouns,
    origin,
    career,
    temperament,
    ambition,
    appearance,
  };
}

export function readSetupDraft(): Draft | null {
  try {
    const data = localStorage.getItem(key);
    if (!data) return null;
    const value: unknown = JSON.parse(data);
    if (
      !record(value) ||
      !isOneOf(value.stage, [0, 1, 2]) ||
      !isOneOf(value.mode, ["custom", "archetype", "random"]) ||
      !isIndex(value.preset, archetypes.length) ||
      !isIndex(value.draw, Number.MAX_SAFE_INTEGER) ||
      !record(value.locks)
    )
      return null;

    const world = readWorld(value.world);
    const character = readCharacter(value.character);
    if (!world || !character) return null;
    const locks: Locks = {};
    for (const { key: field } of fields) {
      if (value.locks[field] === true) locks[field] = true;
    }
    const stage = !world.seed.trim()
      ? 0
      : value.stage === 2 && !validCharacter(character)
        ? 1
        : value.stage;
    return {
      stage,
      world,
      character,
      mode: value.mode,
      preset: value.preset,
      locks,
      draw: value.draw,
    };
  } catch {
    return null;
  }
}

export function persistSetupDraft(draft: Draft): void {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Character creation still works when browser storage is unavailable.
  }
}

export function clearSetupDraft(): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // The game can start even when browser storage is unavailable.
  }
}
