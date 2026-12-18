import { memo } from "react";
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
      {
        name: "Reverse Mountain",
        description:
          "Les courants convergent vers un canal de Red Line. Dans le carnet, relevez sa route via Loguetown pour rejoindre le Cap des Jumeaux. Le passage est à sens unique.",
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
          "Une ville d’East Blue liée à Gol D. Roger, sur la route qui mène vers Grand Line. Elle figure sur la carte des nouvelles parties Pirate. Les autres équipages peuvent relever sa route après une première nouvelle escale.",
      },
      {
        name: "Cap des Jumeaux et Whisky Peak",
        description:
          "Deux escales jouables du Paradis. Le phare du cap marque le début de Grand Line. Une fois le Log Pose réglé, il guide vers Whisky Peak sur Cactus Island.",
      },
      {
        name: "Little Garden et Drum",
        description:
          "Little Garden conserve une faune préhistorique. Drum est une île hivernale connue pour la médecine. Dans cette aventure, une mission dans la jungle permet d’obtenir un Eternal Pose vers Drum.",
      },
      {
        name: "Alabasta",
        description:
          "Un royaume désertique du Paradis. À partir du port de Nanohana, suivez les caravanes jusqu’à la capitale, Alubarna. Le départ aux heures fraîches épargne la santé de l’équipage.",
      },
      {
        name: "Jaya et le Knock-Up Stream",
        description:
          "Mock Town accueille les équipages de Jaya. Au large, le Knock-Up Stream projette l’eau vers le ciel. Dans le carnet, relevez le cap de Jaya depuis Nanohana après une escale à Alubarna, puis comparez les observations du courant et les témoignages.",
      },
      {
        name: "Skypiea et l’île des Anges",
        description:
          "Skypiea se trouve dans les mers du ciel. Dans le carnet, l’île des Anges accueille les voyageurs partis de Jaya par le Knock-Up Stream. Un relevé de la mer de nuages permet de repérer les courants de retour.",
      },
      {
        name: "Port-Écume",
        description:
          "Votre port de départ se trouve dans un archipel d’East Blue créé pour le jeu. La graine du monde détermine les autres escales de cet archipel.",
      },
      {
        name: "Water Seven",
        description:
          "La cité des canaux est réputée pour ses charpentiers de marine. Dans le carnet, relevez son cap à Jaya après avoir exploré la mer de nuages. Le chantier aménage la coque ou le gréement.",
      },
      {
        name: "Sabaody",
        description:
          "L’archipel se situe près du passage vers le Nouveau Monde.",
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
          "Paramecia, Zoan et Logia sont les trois familles. Les marchands de Water Seven proposent trois fruits. Chaque pouvoir est permanent et son porteur perd la faculté de nager.",
      },
      {
        name: "Haki",
        description:
          "Sur Grand Line, l’observation puis l’armement s’apprennent dans Équipage, sous Pouvoirs. Ces deux formes réduisent la fatigue en duel. Le Haki des rois est une forme rare.",
      },
      {
        name: "Log Pose",
        description:
          "Ce compas se règle sur les champs magnétiques des îles de Grand Line. Le réglage au Cap des Jumeaux prend six heures de jeu et ouvre la route vers Whisky Peak.",
      },
      {
        name: "Eternal Pose",
        description:
          "Ce compas conserve le cap d’une île précise. Une fois obtenu à Little Garden, celui de Drum ouvre la liaison sans attendre un nouveau réglage du Log Pose.",
      },
      {
        name: "Ponéglyphes et One Piece",
        description:
          "Les Ponéglyphes portent des inscriptions anciennes. Le trésor évoqué par Gol D. Roger, le One Piece, donne leur cap à de nombreux pirates.",
      },
    ],
  },
];

export const OnePieceAtlas = memo(function OnePieceAtlas() {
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
});
