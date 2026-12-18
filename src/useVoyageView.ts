import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import type { VoyageView } from "./VoyageNavigation";

export const portViews = [
  { id: "port-contacts-title", label: "Contacts" },
  { id: "voyage-contracts-title", label: "Contrats" },
  { id: "voyage-market-title", label: "Marché" },
] as const;

export const crewViews = [
  { id: "voyage-career-title", label: "Carrière" },
  { id: "voyage-pirate-title", label: "Pavillon" },
  { id: "voyage-gifts-title", label: "Dons" },
  { id: "voyage-powers-title", label: "Pouvoirs" },
  { id: "voyage-duel-title", label: "Duel" },
] as const;

const expeditionsTarget = "pirate-expeditions-title";

function findView(id: string): VoyageView | null {
  if (
    id === "voyage-activities-title" ||
    id.startsWith("voyage-activity-control-")
  )
    return "stop";
  if (id === "voyage-journal-title") return "journal";
  if (id === "voyage-port-title" || portViews.some((panel) => panel.id === id))
    return "port";
  if (
    id === "voyage-crew-title" ||
    id === "powers-haki-title" ||
    id === expeditionsTarget ||
    crewViews.some((panel) => panel.id === id)
  )
    return "crew";
  if (
    id.startsWith("voyage-island-") ||
    id.startsWith("voyage-offshore-summary-") ||
    [
      "voyage-chart-title",
      "voyage-departures-title",
      "voyage-atlas-title",
      "voyage-grand-line-title",
      "voyage-log-pose-title",
      "voyage-paradise-title",
      "voyage-alabasta-title",
      "voyage-jaya-title",
      "voyage-sky-title",
      "voyage-water-seven-title",
    ].includes(id)
  )
    return "map";
  return null;
}

function revealTitle(id: string) {
  const heading =
    document.getElementById(id) ??
    (id === expeditionsTarget
      ? document.getElementById("voyage-pirate-title")
      : null);
  if (!heading) return;
  if (
    heading instanceof HTMLElement &&
    heading.tagName === "SUMMARY" &&
    heading.parentElement instanceof HTMLDetailsElement
  ) {
    heading.parentElement.open = true;
  }
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start" });
}

function duelTarget(id: string, isDueling: boolean) {
  return isDueling && (!id || id === "voyage-crew-title")
    ? "voyage-duel-title"
    : id;
}

export function useVoyageView(isDueling: boolean, pirate: boolean) {
  const [fragment, setFragment] = useState(() =>
    duelTarget(window.location.hash.slice(1), isDueling),
  );
  const [target, query] = fragment.split("?", 2);
  const requestedReturn = new URLSearchParams(query).get("retour");
  const returnTo =
    requestedReturn &&
    (findView(requestedReturn) === "map" ||
      requestedReturn === "powers-haki-title")
      ? requestedReturn
      : "voyage-departures-title";
  const requestedFocus = useRef(Boolean(findView(target)));
  const active = findView(target) ?? (isDueling ? "crew" : "stop");
  const port = portViews.find(({ id }) => id === target)?.id ?? portViews[0].id;
  const crewTarget =
    target === "powers-haki-title"
      ? "voyage-powers-title"
      : target === expeditionsTarget
        ? "voyage-pirate-title"
        : (crewViews.find(({ id }) => id === target)?.id ??
          (isDueling ? "voyage-duel-title" : crewViews[0].id));
  const crew =
    !pirate && crewTarget === "voyage-pirate-title"
      ? crewViews[0].id
      : crewTarget;

  useEffect(() => {
    function syncLocation() {
      const next = duelTarget(window.location.hash.slice(1), isDueling);
      const [id] = next.split("?", 1);
      if (id && !findView(id)) return;
      requestedFocus.current = true;
      setFragment(next);
    }
    window.addEventListener("hashchange", syncLocation);
    return () => window.removeEventListener("hashchange", syncLocation);
  }, [isDueling]);

  useLayoutEffect(() => {
    if (!requestedFocus.current) return;
    requestedFocus.current = false;
    if (
      target === "voyage-duel-title" &&
      duelTarget(window.location.hash.slice(1), isDueling) === target &&
      window.location.hash !== `#${target}`
    ) {
      window.history.replaceState(null, "", `#${target}`);
    }
    if (findView(target))
      revealTitle(
        !pirate && crewTarget === "voyage-pirate-title" ? crew : target,
      );
    else if (!target)
      revealTitle(isDueling ? "voyage-duel-title" : "voyage-activities-title");
  }, [fragment, target, isDueling, crewTarget, crew, pirate]);

  function open(next: string) {
    if (next === fragment) return;
    window.history.pushState(null, "", `#${next}`);
    requestedFocus.current = true;
    setFragment(next);
  }

  function navigate(event: MouseEvent<HTMLElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if (!(event.target instanceof Element)) return;
    const href = event.target.closest("a[href^='#']")?.getAttribute("href");
    if (!href) return;
    const next = duelTarget(href.slice(1), isDueling);
    const [id] = next.split("?", 1);
    if (id === "voyage-encounter-title") {
      event.preventDefault();
      revealTitle(id);
      return;
    }
    if (!findView(id)) return;
    event.preventDefault();
    if (next === fragment) {
      revealTitle(id);
      return;
    }
    open(next);
  }

  return { active, port, crew, target, returnTo, navigate, open };
}
