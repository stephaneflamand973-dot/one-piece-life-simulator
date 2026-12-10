import type { ActivityId, EventId, Island, Stats, WorldConfig } from "./model";

export const startingIsland: Island = {
  id: "port-ecume",
  name: "Port-Écume",
  description:
    "Un port marchand où se croisent pêcheurs, artisans et équipages de passage.",
};

export const loguetown: Island = {
  id: "loguetown",
  name: "Loguetown",
  description:
    "Un grand port d’East Blue avant l’entrée de Grand Line. Sa place garde le souvenir de la fin de Gol D. Roger, le Roi des Pirates.",
};

export const twinCape: Island = {
  id: "twin-cape",
  name: "Cap des Jumeaux",
  description:
    "Au pied de Reverse Mountain, le phare marque le début des routes de Grand Line. Les équipages y laissent leur Log Pose prendre le cap.",
};

export const whiskyPeak: Island = {
  id: "whisky-peak",
  name: "Whisky Peak",
  description:
    "Une ville portuaire de Cactus Island, au pied de reliefs en forme de cactus. Les nouveaux équipages y échangent leurs premières nouvelles du Paradis.",
};

export const littleGarden: Island = {
  id: "little-garden",
  name: "Little Garden",
  description:
    "Une île de jungle où vivent encore des créatures préhistoriques. Les équipages de passage partagent leurs relevés au bord de la mangrove.",
};

export const drumIsland: Island = {
  id: "drum-island",
  name: "Île de Drum",
  description:
    "Une île hivernale aux montagnes en forme de tambour. En quittant le quai, le vent froid et la neige ralentissent l’exploration.",
};

export const nanohana: Island = {
  id: "nanohana",
  name: "Nanohana",
  description:
    "Le port d’Alabasta s’ouvre sur les routes du désert. Au marché, les équipages se ravitaillent avant de rejoindre les caravanes.",
};

export const alubarna: Island = {
  id: "alubarna",
  name: "Alubarna",
  description:
    "La capitale d’Alabasta s’élève au-dessus du désert. Les caravanes rejoignent ses marchés en suivant les relais de ravitaillement.",
};

export const jaya: Island = {
  id: "jaya",
  name: "Jaya",
  description:
    "À Mock Town, les équipages échangent des récits d’îles célestes. Au large, des courants violents soulèvent la mer à des heures difficiles à prévoir.",
};

export const skypiea: Island = {
  id: "skypiea",
  name: "Skypiea",
  description:
    "L’île des Anges borde la mer de nuages. À l’arrivée, des balises flottantes guident les équipages vers la plage.",
};

export const islands: readonly Island[] = [
  {
    id: "havre-luciole",
    name: "Havre-Lucioles",
    description:
      "Les flottilles suivent les lanternes des maisons sur pilotis.",
  },
  {
    id: "anse-safran",
    name: "Anse du Safran",
    description:
      "Des terrasses d'épices descendent jusqu'à un marché de voiles jaunes.",
  },
  {
    id: "falaises-sel",
    name: "Falaises de Sel",
    description:
      "Des treuils hissent les ballots depuis les quais creusés dans la roche.",
  },
  {
    id: "baie-cendree",
    name: "Baie Cendrée",
    description:
      "Des sources chaudes alimentent les ateliers au pied d'un ancien volcan.",
  },
  {
    id: "estive-bleue",
    name: "Estive Bleue",
    description:
      "Un vieux bac relie les villages installés des deux côtés d'un fjord.",
  },
  {
    id: "moulins-gris",
    name: "Moulins Gris",
    description:
      "Les meuniers dressent leurs moulins au-dessus de grands marais salants.",
  },
  {
    id: "pinacle-verre",
    name: "Pinacle de Verre",
    description:
      "Les verriers partagent leurs fours à l'abri des tours de basalte.",
  },
  {
    id: "relais-souffle",
    name: "Relais du Souffle",
    description:
      "Un chantier de voilerie occupe l'ancien observatoire des vents.",
  },
];

export const climateDetail: Record<WorldConfig["climate"], string> = {
  temperate: "Les vents restent modérés sur les routes maritimes.",
  tropical: "Les départs suivent le rythme des averses tropicales.",
  harsh: "Les rafales froides et la houle compliquent les traversées.",
};

export const activities: Record<
  ActivityId,
  {
    title: string;
    text: string;
    hours: number;
    energy: number;
    coins: number;
    effects: Partial<Stats>;
  }
> = {
  work: {
    title: "Journée de travail",
    text: "Les commerçants du quai paient une fois les cargaisons déchargées.",
    hours: 4,
    energy: 22,
    coins: 0,
    effects: { coins: 18, skill: 1, reputation: 2, morale: -3 },
  },
  train: {
    title: "Entraînement",
    text: "Une séance d'endurance et de précision améliore votre maîtrise.",
    hours: 3,
    energy: 20,
    coins: 0,
    effects: { health: -4, skill: 7 },
  },
  explore: {
    title: "Expédition",
    text: "Vous relevez les sentiers côtiers et les mouillages de l'île.",
    hours: 4,
    energy: 24,
    coins: 0,
    effects: { health: -3, skill: 2, reputation: 2, morale: 4 },
  },
  rest: {
    title: "Repos",
    text: "Un repas chaud et quelques heures à l'abri facilitent la récupération.",
    hours: 6,
    energy: 0,
    coins: 0,
    effects: { health: 16, energy: 44, morale: 9 },
  },
  trade: {
    title: "Échange au marché",
    text: "Vous achetez des provisions fraîches et échangez les nouvelles avec les marchands.",
    hours: 2,
    energy: 10,
    coins: 12,
    effects: { health: 8, morale: 6, reputation: 5 },
  },
};

interface EventChoice {
  id: string;
  label: string;
  result: string;
  effects: Partial<Stats>;
}

export const events: Record<
  EventId,
  { title: string; text: string; choices: EventChoice[] }
> = {
  "marine-patrol": {
    title: "Patrouille de la Marine",
    text: "Votre pavillon figure sur un avis de recherche. Au mouillage, la Marine demande à vérifier les registres de votre navire.",
    choices: [
      {
        id: "inspect",
        label: "Accepter l’inspection",
        result:
          "Le contrôle s’achève au quai. Votre équipage retrouve sa liberté de mouvement, et les témoins se souviennent de votre calme.",
        effects: { morale: -6, reputation: 2 },
      },
      {
        id: "wait",
        label: "Patienter au mouillage",
        result:
          "L’équipage tient le quart pendant que la patrouille vérifie ses avis. Le port rouvre après cette attente.",
        effects: { energy: -8, reputation: -1 },
      },
    ],
  },
  wreck: {
    title: "La chaloupe renversée",
    text: "Une chaloupe dérive au bord des rochers. Son équipage vous fait signe. Le courant se renforce.",
    choices: [
      {
        id: "rescue",
        label: "Aider l'équipage",
        result:
          "Vous ramenez l'équipage jusqu'au quai. Le courant vous laisse quelques bleus.",
        effects: { health: -9, energy: -9, reputation: 12, morale: 7 },
      },
      {
        id: "warn",
        label: "Prévenir les secours",
        result:
          "La vigie envoie un canot de secours après avoir reçu votre signalement.",
        effects: { reputation: 4, morale: 2 },
      },
    ],
  },
  surveyor: {
    title: "La carte déchirée",
    text: "Une géomètre cherche quelqu'un pour vérifier le tracé d'un ancien chenal avant la marée haute.",
    choices: [
      {
        id: "chart",
        label: "Inspecter le chenal",
        result:
          "Vos relevés lui permettent de corriger la carte. Elle partage ses outils et sa prime.",
        effects: { energy: -12, skill: 8, coins: 18, reputation: 2 },
      },
      {
        id: "coach",
        label: "Partager vos repères du quai",
        result: "Vous dressez un croquis des amers ensemble à l'abri du vent.",
        effects: { skill: 4, morale: 4, reputation: 3 },
      },
    ],
  },
  festival: {
    title: "Les feux du solstice",
    text: "Le hameau prépare un repas de nuit sur le quai. La cuisine commune cherche des volontaires.",
    choices: [
      {
        id: "serve",
        label: "Prêter main-forte en cuisine",
        result:
          "Vous partagez le repas avec les bénévoles après le dernier service.",
        effects: { energy: -7, morale: 11, reputation: 7 },
      },
      {
        id: "music",
        label: "Rejoindre les musiciens",
        result:
          "Vous passez la soirée en musique et apprenez un nouveau rythme.",
        effects: { morale: 8, skill: 3 },
      },
    ],
  },
  squall: {
    title: "Le grain de travers",
    text: "La météo bascule. Un abri se trouve à proximité et plusieurs amarres du ponton cèdent.",
    choices: [
      {
        id: "secure",
        label: "Sécuriser le ponton",
        result:
          "Les bateaux tiennent bon grâce aux nouvelles amarres. La manœuvre vous épuise.",
        effects: { health: -7, energy: -12, skill: 4, reputation: 9 },
      },
      {
        id: "shelter",
        label: "Gagner l'abri le plus proche",
        result: "Vous attendez la fin du grain avec les habitants du quai.",
        effects: { energy: 5, morale: 2 },
      },
    ],
  },
};
