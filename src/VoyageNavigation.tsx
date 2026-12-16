import type { MouseEventHandler } from "react";
import {
  Anchor,
  BookOpen,
  Clock3,
  Coins,
  Compass,
  FolderOpen,
  HeartPulse,
  Store,
  UsersRound,
  Zap,
} from "lucide-react";
import "./voyage-workspace.css";

export type VoyageView = "stop" | "map" | "port" | "crew" | "journal";

const destinations = [
  {
    view: "stop",
    label: "Escale",
    target: "voyage-activities-title",
    icon: Anchor,
  },
  { view: "map", label: "Carte", target: "voyage-chart-title", icon: Compass },
  { view: "port", label: "Port", target: "voyage-port-title", icon: Store },
  {
    view: "crew",
    label: "Équipage",
    target: "voyage-crew-title",
    icon: UsersRound,
  },
  {
    view: "journal",
    label: "Journal",
    target: "voyage-journal-title",
    icon: BookOpen,
  },
] as const;

const formatNumber = new Intl.NumberFormat("fr");

export function VoyageNavigation({
  active,
  quickStats,
  onOpenSaves,
}: {
  active: VoyageView;
  quickStats?: { health: number; energy: number; coins: number; hour: string };
  onOpenSaves: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <nav className="voyage-dock" aria-label="Navigation du carnet">
      {quickStats && (
        <div className="voyage-dock-overview">
          <div
            className="voyage-dock-stats"
            role="group"
            aria-label="Ressources et heure"
          >
            <span title="Santé">
              <HeartPulse size={13} aria-hidden="true" />
              <span className="voyage-sr-only">Santé </span>
              {quickStats.health}
            </span>
            <span title="Énergie">
              <Zap size={13} aria-hidden="true" />
              <span className="voyage-sr-only">Énergie </span>
              {quickStats.energy}
            </span>
            <span title="Pièces">
              <Coins size={13} aria-hidden="true" />
              <span className="voyage-sr-only">Pièces </span>
              {formatNumber.format(quickStats.coins)}
            </span>
            <span title="Heure">
              <Clock3 size={13} aria-hidden="true" />
              <span className="voyage-sr-only">Heure </span>
              {quickStats.hour}
            </span>
          </div>
          <button
            className="voyage-dock-saves"
            type="button"
            aria-label="Sauvegardes de la partie"
            aria-haspopup="dialog"
            onClick={onOpenSaves}
          >
            <FolderOpen size={17} aria-hidden="true" />
            <span>Sauvegardes</span>
          </button>
        </div>
      )}
      {destinations.map(({ view, label, target, icon: Icon }) => (
        <a
          key={view}
          href={`#${target}`}
          aria-current={active === view ? "page" : undefined}
        >
          <span className="voyage-dock-icon">
            <Icon size={20} aria-hidden="true" />
          </span>
          <span>{label}</span>
        </a>
      ))}
    </nav>
  );
}
