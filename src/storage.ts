import { isGameState, type GameState } from "./sim";

export const storageKey = "one-piece.life-simulator.save";
const version = 1;

export function encodeSave(state: GameState): string {
  return JSON.stringify({ version, state }, null, 2);
}

export function decodeSave(data: string): GameState {
  const save: unknown = JSON.parse(data);
  if (
    !save ||
    typeof save !== "object" ||
    !("version" in save) ||
    save.version !== version
  ) {
    throw new Error("Cette version de sauvegarde est incompatible.");
  }
  if (!("state" in save) || !isGameState(save.state)) {
    throw new Error("Le contenu de la sauvegarde est incomplet ou invalide.");
  }
  return save.state;
}
