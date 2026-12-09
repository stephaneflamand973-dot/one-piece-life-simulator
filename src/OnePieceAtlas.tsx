import {
  Anchor,
  BookOpen,
  ChevronDown,
  Compass,
  Flag,
  Sparkles,
} from "lucide-react";
import "./one-piece-atlas.css";

const chapters = [
  {
    title: "Mers et passages",
    icon: Compass,
    entries: [
      {
        name: "Les quatre Blues",
        description:
          "East Blue accueille votre voyage. West Blue, North Blue et South Blue se trouvent de l’autre côté des grandes frontières maritimes.",
      },
      {
        name: "Red Line et Calm Belt",
        description:
          "Red Line est un continent qui fait le tour du monde. De part et d’autre de Grand Line, le Calm Belt est une zone de calme peuplée de Rois des mers.",
      },
      {
        name: "Grand Line",
        description:
          "Les courants de Reverse Mountain mènent au Paradis, la première moitié de Grand Line. Au-delà de Red Line s’étend le Nouveau Monde.",
      },
    ],
  },
  {
    title: "Escales",
    icon: Anchor,
    entries: [
      {
        name: "Loguetown",
        description:
          "Une ville d’East Blue liée à Gol D. Roger, sur la route qui mène vers Grand Line. Elle figure sur la carte des nouvelles parties Pirate.",
      },
      {
        name: "Port-Écume",
        description:
          "Votre port de départ se trouve dans un archipel d’East Blue créé pour le jeu. La graine du monde détermine les autres escales de cet archipel.",
      },
      {
        name: "Water Seven et Sabaody",
        description:
          "Deux repères du Paradis. Water Seven abrite des chantiers navals réputés. L’archipel Sabaody se situe près du passage vers le Nouveau Monde.",
      },
    ],
  },
  {
    title: "Factions et primes",
    icon: Flag,
    entries: [
      {
        name: "Équipages pirates",
        description:
          "Chaque équipage poursuit ses ambitions sous son propre pavillon. La carrière Pirate vous permet de fonder le vôtre, de recruter et de mener des expéditions.",
      },
      {
        name: "Marine et Gouvernement mondial",
        description:
          "Le Gouvernement mondial réunit des royaumes et des institutions. Sa force navale, la Marine, patrouille en mer et recherche les équipages mis à prix.",
      },
      {
        name: "Armée révolutionnaire",
        description:
          "Cette organisation s’oppose à l’autorité du Gouvernement mondial, avec des objectifs qui lui sont propres.",
      },
      {
        name: "Berrys et avis de recherche",
        description:
          "Le berry est la monnaie de cet univers. Une prime représente la récompense promise pour une capture. Dans le jeu, plus elle monte, plus les patrouilles de la Marine deviennent probables.",
      },
    ],
  },
  {
    title: "Pouvoirs, instruments et trésors",
    icon: Sparkles,
    entries: [
      {
        name: "Fruits du Démon",
        description:
          "Un fruit confère un pouvoir à qui le mange et lui fait perdre la faculté de nager. Les fruits sont regroupés en trois familles, Paramecia, Zoan et Logia.",
      },
      {
        name: "Haki",
        description:
          "Aussi appelé fluide, il se manifeste sous les formes de l’Observation, de l’Armement et, plus rarement, des Rois.",
      },
      {
        name: "Log Pose",
        description:
          "Ce compas se règle sur les champs magnétiques des îles de Grand Line et aide à trouver la prochaine escale.",
      },
      {
        name: "Ponéglyphes et One Piece",
        description:
          "Les Ponéglyphes portent des inscriptions anciennes. Le trésor évoqué par Gol D. Roger, le One Piece, donne leur cap à de nombreux pirates.",
      },
    ],
  },
];

export function OnePieceAtlas() {
  return (
    <section className="one-piece-atlas" aria-labelledby="voyage-atlas-title">
      <header className="one-piece-atlas-heading">
        <h2 id="voyage-atlas-title" tabIndex={-1}>
          <BookOpen size={24} aria-hidden="true" />
          Atlas de One Piece
        </h2>
      </header>
      <div className="one-piece-atlas-chapters">
        {chapters.map(({ title, icon: Icon, entries }) => (
          <details key={title} name="one-piece-atlas">
            <summary>
              <Icon size={19} aria-hidden="true" />
              <span>{title}</span>
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <dl>
              {entries.map(({ name, description }) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
    </section>
  );
}
