import type { Character, WorldConfig } from "./sim";

export const defaultWorld: WorldConfig = {
  seed: "AUBE-271",
  climate: "temperate",
  difficulty: "balanced",
  pace: "normal",
};

export const defaultCharacter: Character = {
  name: "Namiya Vale",
  age: 21,
  pronouns: "elle",
  origin: "Port-Écume",
  career: "Cartographe",
  temperament: "Curieux",
  ambition: "Tracer sa propre route",
  appearance: "Manteau de toile et foulard indigo",
};

export const characterOptions = {
  pronouns: ["elle", "il", "iel"],
  origin: [
    "Port-Écume",
    "Loguetown",
    "Archipel des Brumes",
    "Île du Levant",
    "Côte des Récifs",
    "Îles du Nord",
  ],
  career: [
    "Cartographe",
    "Marchand",
    "Mécanicien",
    "Médecin",
    "Duelliste",
    "Cuisinier",
    "Pirate",
  ],
  temperament: [
    "Curieux",
    "Prudent",
    "Téméraire",
    "Stoïque",
    "Chaleureux",
    "Indépendant",
  ],
  ambition: [
    "Tracer sa propre route",
    "Réunir un équipage",
    "Rétablir l’atelier familial",
    "Explorer les mers oubliées",
    "Fonder un port libre",
  ],
  appearance: [
    "Manteau de toile et foulard indigo",
    "Tresses cuivrées et veste de quart",
    "Cheveux courts et boucle d’oreille en cuivre",
    "Chapeau de paille tressée et manteau crème",
    "Lunettes de pont et ciré vert",
  ],
} as const;

export const archetypes = [
  {
    label: "Cartographe du large",
    character: defaultCharacter,
  },
  {
    label: "Mécanicien des récifs",
    character: {
      name: "Solenn Rive",
      age: 28,
      pronouns: "iel",
      origin: "Côte des Récifs",
      career: "Mécanicien",
      temperament: "Stoïque",
      ambition: "Rétablir l’atelier familial",
      appearance: "Lunettes de pont et ciré vert",
    },
  },
  {
    label: "Duelliste des brumes",
    character: {
      name: "Ivo Sillage",
      age: 24,
      pronouns: "il",
      origin: "Archipel des Brumes",
      career: "Duelliste",
      temperament: "Téméraire",
      ambition: "Réunir un équipage",
      appearance: "Tresses cuivrées et veste de quart",
    },
  },
  {
    label: "Pirate d’East Blue",
    character: {
      name: "Esmé Rivage",
      age: 23,
      pronouns: "elle",
      origin: "Port-Écume",
      career: "Pirate",
      temperament: "Indépendant",
      ambition: "Réunir un équipage",
      appearance: "Manteau de toile et foulard indigo",
    },
  },
] satisfies { label: string; character: Character }[];

export const fields = [
  { key: "name", label: "Nom" },
  { key: "age", label: "Âge" },
  { key: "pronouns", label: "Pronoms" },
  { key: "origin", label: "Origine" },
  { key: "career", label: "Carrière" },
  { key: "temperament", label: "Tempérament" },
  { key: "ambition", label: "Ambition" },
  { key: "appearance", label: "Apparence" },
] as const satisfies readonly { key: keyof Character; label: string }[];

type Locks = Partial<Record<keyof Character, boolean>>;

const names = [
  "Ari Écume",
  "Mira Vents",
  "Ivo Sillage",
  "Alba Nacre",
  "Solenn Rive",
  "Lio Marée",
  "Namiya Vale",
  "Orin Celte",
  "Esmé Rivage",
  "Cassian Houle",
  "Oona Sable",
];

const ages = Array.from({ length: 53 }, (_, index) => 18 + index);

function seedIndex(input: string, length: number) {
  let hash = 2166136261;
  for (const letter of input) {
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 16777619);
  }
  return (hash >>> 0) % length;
}

function pick<T>(options: readonly T[], current: T, seed: string): T {
  const available = options.filter((option) => option !== current);
  return available[seedIndex(seed, available.length)] ?? current;
}

export function randomizeCharacter(
  current: Character,
  seed: string,
  draw: number,
  locks: Locks,
  only?: keyof Character,
): Character {
  const next = { ...current };
  for (const { key } of fields) {
    if (locks[key] || (only && key !== only)) continue;
    const fieldSeed = JSON.stringify([seed, draw, key]);
    if (key === "name") next.name = pick(names, current.name, fieldSeed);
    else if (key === "age") next.age = pick(ages, current.age, fieldSeed);
    else
      next[key] = pick<string>(characterOptions[key], current[key], fieldSeed);
  }
  return next;
}

export function applyArchetype(
  current: Character,
  preset: Character,
  locks: Locks,
): Character {
  return {
    name: locks.name ? current.name : preset.name,
    age: locks.age ? current.age : preset.age,
    pronouns: locks.pronouns ? current.pronouns : preset.pronouns,
    origin: locks.origin ? current.origin : preset.origin,
    career: locks.career ? current.career : preset.career,
    temperament: locks.temperament ? current.temperament : preset.temperament,
    ambition: locks.ambition ? current.ambition : preset.ambition,
    appearance: locks.appearance ? current.appearance : preset.appearance,
  };
}

export function validCharacter(character: Character): boolean {
  return (
    Number.isInteger(character.age) &&
    character.age >= 18 &&
    character.age <= 70 &&
    fields.every(({ key }) => key === "age" || Boolean(character[key].trim()))
  );
}
