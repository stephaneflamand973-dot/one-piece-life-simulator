import type { ActivityId, EventId, FruitId, GameState, Stats } from "./model";

export const fruitExploreBonus = 4;
export const fruitRestBonus = 4;
export const fruitWorkSaving = 4;
export const fruitSeaPenalty = 8;
export const hakiDuelSaving = 3;

export const fruitEncounters = {
  lien: {
    event: "water-seven-laguna",
    action: "winch",
    hint: "Lors de l’alerte à l’Aqua Laguna, nouez les amarres à distance pour éviter les blessures.",
    label: "Nouer les amarres à distance",
    result:
      "D’un geste, vous nouez les amarres autour des trois barques. Le treuil les hisse ensemble. Vous touchez votre paie sans une égratignure.",
    effects: { energy: -4, coins: 16 },
  },
  pelage: {
    event: "water-seven-yagara",
    action: "shortcut",
    hint: "À dos de Yagara, passez sous les ponts en marmotte pour économiser vos forces.",
    label: "Passer sous les ponts en marmotte",
    result:
      "Vous vous changez en marmotte et vous blottissez entre deux paniers. Le Yagara file sous les ponts. Au marché, le marchand vous paie la course express.",
    effects: { energy: -1, skill: 3, coins: 10 },
  },
  brume: {
    event: "water-seven-train",
    action: "sort",
    hint: "À la gare, infiltrez le fourgon en brume pour résoudre l’erreur de tri et toucher la prime entière.",
    label: "Inspecter le fourgon en brume",
    result:
      "Sous forme de brume, vous passez par la lucarne du fourgon. Le registre confirme que le second sac doit rester à quai. La postière vous verse la prime entière.",
    effects: { skill: 4, coins: 12 },
  },
} satisfies Record<
  FruitId,
  {
    event: EventId;
    action: string;
    hint: string;
    label: string;
    result: string;
    effects: Partial<Stats>;
  }
>;

const fruitActivities: Partial<Record<ActivityId, FruitId>> = {
  explore: "lien",
  rest: "pelage",
  work: "brume",
};

const fruitNotes: Record<FruitId, string> = {
  lien: "Les cordages se nouent à distance et vous aident à explorer.",
  pelage: "Sous votre forme de marmotte, vous récupérez à l’abri.",
  brume:
    "Vous vous changez en brume pour économiser vos forces sur le chantier.",
};

export function getActivityFruitNote(state: GameState, activity: ActivityId) {
  const fruit = state.powers?.fruit;
  return fruit && fruitActivities[activity] === fruit ? fruitNotes[fruit] : "";
}
