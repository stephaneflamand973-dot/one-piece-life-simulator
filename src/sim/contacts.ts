import { waterSeven } from "./content";
import { energyFor, hoursFor, resourceBlock } from "./costs";
import type {
  ActionCost,
  ActivityForecastEffect,
  GameState,
  PortRelation,
  Stats,
} from "./model";
import { advanceTurn, statForecast, statsAfterCost } from "./turn";

export const contactServiceThreshold = 2;
export const maxContactTrust = 4;

export type ContactActionKind = "help" | "service";
type ContactRank = "Inconnu" | "Connaissance" | "Allié" | "Ami";

export interface ContactAction {
  label: string;
  description: string;
  cost: ActionCost;
  effects: ActivityForecastEffect[];
  blockReason: string | null;
}

export interface PortContact {
  name: string;
  role: string;
  description: string;
  trust: number;
  rank: ContactRank;
  actions: Record<ContactActionKind, ContactAction>;
}

const services = {
  meal: {
    label: "Partager un repas",
    description: "Un repas chaud vous rend de l’énergie et du moral.",
    ally: { energy: 12, morale: 8 },
    friend: { energy: 18, morale: 12 },
  },
  care: {
    label: "Recevoir des soins",
    description: "Des soins au calme améliorent votre santé et votre moral.",
    ally: { health: 12, morale: 4 },
    friend: { health: 18, morale: 6 },
  },
  advice: {
    label: "Prendre conseil à l’atelier",
    description: "Une démonstration pratique améliore votre savoir-faire.",
    ally: { skill: 4 },
    friend: { skill: 7 },
  },
} satisfies Record<
  string,
  {
    label: string;
    description: string;
    ally: Partial<Stats>;
    friend: Partial<Stats>;
  }
>;

interface ContactProfile {
  name: string;
  role: string;
  description: string;
  help: string;
  service: keyof typeof services;
}

const profiles: Partial<Record<string, ContactProfile>> = {
  "port-ecume": {
    name: "Mara",
    role: "Cantinière du quai",
    description:
      "Mara sert le premier repas du jour aux pêcheurs qui rentrent au port.",
    help: "Vous portez les caisses de légumes jusqu’à la cantine de Mara.",
    service: "meal",
  },
  "havre-luciole": {
    name: "Ilana",
    role: "Soigneuse des pilotis",
    description:
      "On reconnaît le dispensaire d’Ilana à sa lanterne verte, allumée même à marée basse.",
    help: "Vous aidez Ilana à sécher et à ranger les bandes de lin du dispensaire.",
    service: "care",
  },
  "anse-safran": {
    name: "Samir",
    role: "Cuisinier du marché",
    description:
      "Samir prépare ses bouillons sous les voiles du marché, au pied des terrasses d’épices.",
    help: "Vous faites le tri dans les paniers d’herbes que Samir a rapportés des terrasses.",
    service: "meal",
  },
  "falaises-sel": {
    name: "Soline",
    role: "Mécanicienne des treuils",
    description:
      "Soline connaît le bruit de chaque treuil du port. Une seule poulie grinçante suffit à l’alerter.",
    help: "Vous graissez les poulies du quai et rangez les outils avec Soline.",
    service: "advice",
  },
  "baie-cendree": {
    name: "Ivo",
    role: "Gardien des bains",
    description:
      "Ivo entretient les bassins où les artisans viennent soulager leurs courbatures après le travail.",
    help: "Vous dégagez des feuilles du canal qui alimente les bains d’Ivo.",
    service: "care",
  },
  "estive-bleue": {
    name: "Maël",
    role: "Aubergiste du bac",
    description:
      "L’auberge de Maël accueille les voyageurs qui attendent la traversée du fjord.",
    help: "Vous installez les tables de l’auberge avant l’arrivée du dernier bac.",
    service: "meal",
  },
  "moulins-gris": {
    name: "Nélia",
    role: "Herboriste des marais",
    description:
      "Nélia connaît les chemins encore praticables quand l’eau monte dans les marais.",
    help: "Vous ramassez avec Nélia les herbes qu’elle fait sécher sous les moulins.",
    service: "care",
  },
  "pinacle-verre": {
    name: "Oren",
    role: "Maître verrier",
    description:
      "Oren règle ses fours en observant la couleur du verre en fusion.",
    help: "Vous nettoyez les moules et triez les chutes de verre à l’atelier d’Oren.",
    service: "advice",
  },
  "relais-souffle": {
    name: "Yuna",
    role: "Voilière de l’observatoire",
    description:
      "Yuna fait essayer ses nouvelles voiles sur la terrasse de l’ancien observatoire.",
    help: "Vous déroulez les toiles et vérifiez les coutures des voiles avec Yuna.",
    service: "advice",
  },
  loguetown: {
    name: "Lise",
    role: "Voilière de Loguetown",
    description:
      "Lise tient un petit atelier de réparation pour les navires qui s’apprêtent à quitter East Blue.",
    help: "Vous pliez les grandes toiles avec Lise avant la fermeture de l’atelier.",
    service: "advice",
  },
  "twin-cape": {
    name: "Mina",
    role: "Intendante du phare",
    description:
      "Mina prépare les provisions pour les équipages qui attendent que leur Log Pose se règle.",
    help: "Vous aidez Mina à porter les paniers depuis le débarcadère.",
    service: "meal",
  },
  "whisky-peak": {
    name: "Dario",
    role: "Herboriste de Cactus Island",
    description:
      "Dario tient un dispensaire près du marché, à l’abri des vents du Paradis.",
    help: "Vous aidez Dario à ranger les remèdes livrés au dispensaire.",
    service: "care",
  },
  "little-garden": {
    name: "Sorën",
    role: "Guide de la mangrove",
    description:
      "Sorën tient un abri pour les équipages et reporte sur sa carte les traces observées à la lisière de la jungle.",
    help: "Vous refixez les planches de l’abri avec Sorën avant la prochaine averse.",
    service: "advice",
  },
  "drum-island": {
    name: "Éline",
    role: "Soigneuse de Drum",
    description:
      "Éline accueille les voyageurs dans un dispensaire chauffé près du débarcadère.",
    help: "Vous transportez du bois sec jusqu’au dispensaire d’Éline.",
    service: "care",
  },
  nanohana: {
    name: "Sahra",
    role: "Intendante des caravanes",
    description:
      "Sahra remplit ses jarres avant d’accueillir les voyageurs à l’entrée du marché.",
    help: "Vous aidez Sahra à ranger l’eau destinée au prochain convoi.",
    service: "meal",
  },
  alubarna: {
    name: "Nadir",
    role: "Copiste d’Alubarna",
    description:
      "Nadir compile des itinéraires et tient à jour les noms des relais du désert.",
    help: "Vous comparez les cartes des derniers voyageurs avec Nadir.",
    service: "advice",
  },
  jaya: {
    name: "Mara",
    role: "Courtière de Mock Town",
    description:
      "Mara tient le registre des navires entrants et compare les récits de ceux qui ont observé la mer se soulever.",
    help: "Vous aidez Mara à classer les relevés des derniers équipages.",
    service: "advice",
  },
  skypiea: {
    name: "Luma",
    role: "Artisane de l’île des Anges",
    description:
      "Luma entretient les abris des voyageurs et explique comment lire les chemins dans la mer de nuages.",
    help: "Vous aidez Luma à dégager les repères laissés par la dernière averse de nuages.",
    service: "care",
  },
  [waterSeven.id]: {
    name: "Néris",
    role: "Charpentière des canaux",
    description:
      "Néris trace ses gabarits au bord du canal pendant que les coques attendent leur tour au chantier.",
    help: "Vous triez les planches et rangez les gabarits de calfatage avec Néris.",
    service: "advice",
  },
};

const fallback: ContactProfile = {
  name: "Rémi",
  role: "Charpentier du port",
  description:
    "Rémi entretient les passerelles qui relient les quais aux ateliers.",
  help: "Vous aidez Rémi à ranger les planches de rechange des passerelles.",
  service: "advice",
};

function commonBlockReason(state: GameState): string | null {
  if (state.pendingEvent) return "Réglez d’abord la rencontre en cours.";
  if (state.stats.health === 0)
    return "Votre santé est à zéro. Reposez-vous d’abord.";
  return null;
}

function helpBlockReason(
  state: GameState,
  relation: PortRelation | undefined,
  cost: ActionCost,
): string | null {
  if (relation?.trust === maxContactTrust)
    return "Votre confiance est au maximum.";
  if (relation?.lastHelpDay === state.day)
    return "Vous avez déjà aidé aujourd’hui. Revenez demain.";
  return resourceBlock(state, cost);
}

function serviceBlockReason(
  state: GameState,
  relation: PortRelation | undefined,
  effects: ActivityForecastEffect[],
): string | null {
  if (!relation || relation.trust < contactServiceThreshold)
    return "Atteignez le rang Allié pour demander ce service.";
  if (relation.lastServiceDay === state.day)
    return "Vous avez déjà reçu ce service aujourd’hui. Revenez demain.";
  if (effects.length === 0)
    return "Les statistiques améliorées par ce service sont déjà au maximum.";
  return null;
}

function rankFor(trust: number): ContactRank {
  if (trust >= maxContactTrust) return "Ami";
  if (trust >= contactServiceThreshold) return "Allié";
  return trust === 1 ? "Connaissance" : "Inconnu";
}

function contactDetails(state: GameState) {
  const profile = Object.hasOwn(profiles, state.location)
    ? (profiles[state.location] ?? fallback)
    : fallback;
  const relation =
    state.portRelations && Object.hasOwn(state.portRelations, state.location)
      ? state.portRelations[state.location]
      : undefined;
  const trust = relation?.trust ?? 0;
  const service = services[profile.service];
  const serviceEffects =
    trust >= maxContactTrust ? service.friend : service.ally;
  const helpCost = {
    hours: hoursFor(state, 2),
    energy: energyFor(state, 8),
    coins: 0,
  };
  const serviceCost = { hours: hoursFor(state, 1), energy: 0, coins: 0 };
  const helpEffects = statForecast(
    state.stats,
    statsAfterCost(state.stats, helpCost, {}),
  );
  const serviceForecast = statForecast(
    state.stats,
    statsAfterCost(state.stats, serviceCost, serviceEffects),
  );
  const block = commonBlockReason(state);

  const contact: PortContact = {
    name: profile.name,
    role: profile.role,
    description: profile.description,
    trust,
    rank: rankFor(trust),
    actions: {
      help: {
        label: "Donner un coup de main",
        description: profile.help,
        cost: helpCost,
        effects: helpEffects,
        blockReason: block ?? helpBlockReason(state, relation, helpCost),
      },
      service: {
        label: service.label,
        description: service.description,
        cost: serviceCost,
        effects: serviceForecast,
        blockReason:
          block ?? serviceBlockReason(state, relation, serviceForecast),
      },
    },
  };
  return { contact, relation, serviceEffects };
}

export function getPortContact(state: GameState): PortContact {
  return contactDetails(state).contact;
}

export function applyContactAction(
  state: GameState,
  kind: ContactActionKind,
): GameState {
  const { contact, relation, serviceEffects } = contactDetails(state);
  const action = contact.actions[kind];
  if (action.blockReason) return state;

  const title = `${contact.name} · ${action.label}`;
  if (kind === "help") {
    const trust = contact.trust + 1;
    const rank = rankFor(trust);
    const rankNote =
      rank === contact.rank ? "" : ` Votre relation passe au rang ${rank}.`;
    const text = `${action.description} Confiance +1.${rankNote}`;
    const next = advanceTurn(state, action.cost, {}, title, text);
    return {
      ...next,
      portRelations: {
        ...state.portRelations,
        [state.location]: { ...relation, trust, lastHelpDay: state.day },
      },
    };
  }

  if (!relation) return state;
  const text = `${contact.name} vous accorde un service. ${action.description}`;
  const next = advanceTurn(state, action.cost, serviceEffects, title, text);
  return {
    ...next,
    portRelations: {
      ...state.portRelations,
      [state.location]: { ...relation, lastServiceDay: state.day },
    },
  };
}
