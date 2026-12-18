import {
  getAlabastaStatus,
  getGrandLineStatus,
  getJayaStatus,
  getParadiseStatus,
  getSkyStatus,
  getWaterSevenStatus,
  type GameState,
} from "./sim";

export function routeShortcut(state: GameState) {
  const waterSevenStage = getWaterSevenStatus(state).stage;
  if (waterSevenStage === "shipyard")
    return { id: "voyage-water-seven-title", label: "Chantier de Water Seven" };
  if (waterSevenStage === "chart" || waterSevenStage === "route")
    return {
      id:
        waterSevenStage === "chart"
          ? "voyage-water-seven-title"
          : "voyage-island-water-seven",
      label: "Cap vers Water Seven",
    };
  if (getSkyStatus(state).stage !== "none")
    return { id: "voyage-sky-title", label: "Routes célestes" };
  switch (getJayaStatus(state).stage) {
    case "chart":
      return { id: "voyage-jaya-title", label: "Relever le cap vers Jaya" };
    case "sail":
      return { id: "voyage-island-jaya", label: "Cap vers Jaya" };
    case "investigate":
      return {
        id: "voyage-jaya-title",
        label: "Enquête sur le Knock-Up Stream",
      };
  }
  switch (getAlabastaStatus(state).stage) {
    case "chart":
      return {
        id: "voyage-alabasta-title",
        label: "Relever le cap vers Nanohana",
      };
    case "sail-nanohana":
      return { id: "voyage-island-nanohana", label: "Cap vers Nanohana" };
    case "prepare":
      return { id: "voyage-alabasta-title", label: "Préparer la caravane" };
    case "caravan":
      return state.location === "alubarna"
        ? { id: "voyage-island-nanohana", label: "Retour à Nanohana" }
        : { id: "voyage-island-alubarna", label: "Caravane vers Alubarna" };
  }
  const paradise = getParadiseStatus(state);
  switch (paradise.stage) {
    case "chart":
      return {
        id: "voyage-paradise-title",
        label: "Relever le cap vers Little Garden",
      };
    case "tracking":
      return {
        id: "voyage-paradise-title",
        label: `Log Pose · encore ${paradise.hoursRemaining} h`,
      };
    case "sail-little-garden":
      return {
        id: "voyage-island-little-garden",
        label: "Cap vers Little Garden",
      };
    case "expedition":
      return {
        id: "voyage-paradise-title",
        label: "Obtenir l’Eternal Pose de Drum",
      };
    case "sail-drum":
      return { id: "voyage-island-drum-island", label: "Cap vers Drum" };
  }
  switch (getGrandLineStatus(state).stage) {
    case "chart":
      return state.visited.length < 2
        ? {
            id: "voyage-departures-title",
            label: "Choisir une première escale",
          }
        : {
            id: "voyage-grand-line-title",
            label: "Relever la route de Loguetown",
          };
    case "to-loguetown":
      return { id: "voyage-island-loguetown", label: "Cap vers Loguetown" };
    case "cross":
      return {
        id: "voyage-grand-line-title",
        label: "Passage de Reverse Mountain",
      };
    case "calibrating":
      return {
        id: "voyage-log-pose-title",
        label: "Log Pose vers Whisky Peak",
      };
    case "ready":
      return state.location === "twin-cape"
        ? { id: "voyage-island-whisky-peak", label: "Cap vers Whisky Peak" }
        : null;
  }
}
