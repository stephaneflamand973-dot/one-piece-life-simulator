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

export const waterSeven: Island = {
  id: "water-seven",
  name: "Water Seven",
  description:
    "Les canaux relient les quais aux chantiers navals. Depuis les ateliers, on entend les charpentiers ajuster les coques et les mâts.",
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

export const localActivityText: Partial<
  Record<string, Partial<Record<ActivityId, string>>>
> = {
  [skypiea.id]: {
    work: "Vous chargez des ballots de nuage dans les barques de l’île des Anges. Les artisans vous paient quand le chargement est arrimé.",
    explore:
      "Vous suivez les balises de l’île des Anges et relevez les chemins que dessinent les courants de la mer de nuages.",
  },
  [alubarna.id]: {
    work: "Les marchands vous paient pour décharger les caravanes et porter leurs réserves d’eau jusqu’aux étals d’Alubarna.",
    explore:
      "Vous arpentez les escaliers d’Alubarna. Depuis les terrasses, vous repérez les pistes que suivent les caravanes en quittant la ville.",
  },
  [drumIsland.id]: {
    work: "Vous dégagez le sentier et portez les provisions du hameau jusqu’au refuge. Le gardien vous paie à la fin de la tournée.",
    explore:
      "Vous suivez les piquets du col enneigé et notez les abris où reprendre votre souffle avant la prochaine montée.",
  },
  [littleGarden.id]: {
    work: "Vous dégagez un chemin entre les racines et portez les caisses jusqu’aux abris. Les intendants du camp paient la tournée.",
    explore:
      "Vous suivez une crête au-dessus des fougères géantes et relevez les passages entre les ravins.",
  },
  [waterSeven.id]: {
    work: "Vous déchargez des planches sur le quai du chantier. Les charpentiers vous paient quand le bois est à l’abri.",
    explore:
      "Vous longez les canaux jusqu’aux écluses et repérez les bassins où les équipages mettent leurs navires à sec.",
  },
};

export const localActivityEvents: Partial<Record<string, readonly EventId[]>> =
  {
    [skypiea.id]: ["sky-beacon", "sky-pontoons", "sky-market"],
    [alubarna.id]: ["desert-jar", "desert-markers", "desert-banquet"],
    [drumIsland.id]: ["drum-trail", "drum-stove", "drum-mail"],
    [littleGarden.id]: ["garden-ravine", "garden-tracks", "garden-camp"],
    [waterSeven.id]: [
      "water-seven-laguna",
      "water-seven-train",
      "water-seven-yagara",
    ],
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
  "sky-beacon": {
    title: "La balise dans la brume",
    text: "Un voile de nuages efface les repères de l’île des Anges. Une balise dérive et une artisane cherche à la replacer avant le retour des barques.",
    choices: [
      {
        id: "realign",
        label: "Replacer la balise",
        result:
          "Vous remorquez la balise jusqu’à son point d’ancrage. L’artisane vous montre comment l’aligner sur le courant et partage sa prime.",
        effects: { energy: -12, skill: 8, coins: 18, reputation: 2 },
      },
      {
        id: "signal",
        label: "Baliser le passage depuis la rive",
        result:
          "Avec l’artisane, vous dressez un signal provisoire et notez une route de repli pour les barques.",
        effects: { skill: 4, morale: 4, reputation: 3 },
      },
    ],
  },
  "sky-pontoons": {
    title: "Les pontons de nuage",
    text: "Deux pontons de nuage s’écartent dans le courant. Sur le plus petit, des voyageurs attendent un passage vers la rive.",
    choices: [
      {
        id: "bridge",
        label: "Rapprocher les pontons",
        result:
          "Vous tirez les amarres jusqu’à rapprocher les deux pontons. Les voyageurs traversent. Les bateliers vous remettent une part de leur prime de secours.",
        effects: {
          health: -9,
          energy: -9,
          coins: 12,
          reputation: 12,
          morale: 7,
        },
      },
      {
        id: "call",
        label: "Appeler les bateliers",
        result:
          "À votre appel, une barque longe le ponton et ramène les voyageurs vers la rive.",
        effects: { reputation: 4, morale: 2 },
      },
    ],
  },
  "sky-market": {
    title: "Le marché des courants",
    text: "Sur une terrasse de l’île des Anges, les vendeurs déplient leurs auvents. Une table commune réunit les voyageurs, et un artisan ouvre son atelier.",
    choices: [
      {
        id: "serve",
        label: "Préparer le repas des voyageurs",
        result:
          "Le repas rassemble voyageurs et habitants. Les vendeurs vous réservent une part de la recette pour le coup de main.",
        effects: { energy: -7, coins: 8, morale: 11, reputation: 7 },
      },
      {
        id: "observe",
        label: "Apprendre à tresser le nuage",
        result:
          "L’artisan vous montre comment tresser deux fibres de nuage sans les rompre. Vous repartez avec votre premier ouvrage.",
        effects: { morale: 8, skill: 3 },
      },
    ],
  },
  "desert-jar": {
    title: "La jarre fendue",
    text: "Sur un escalier d’Alubarna, une roue lâche sous un chariot de ravitaillement. Une jarre se fend et le chariot glisse vers la place.",
    choices: [
      {
        id: "hold",
        label: "Retenir le chariot",
        result:
          "Vous freinez le chariot le temps que les marchands calent sa roue. Les réserves d’eau sont sauvées et les marchands vous dédommagent pour l’effort.",
        effects: {
          health: -9,
          energy: -9,
          coins: 10,
          reputation: 12,
          morale: 7,
        },
      },
      {
        id: "clear",
        label: "Dégager la place et prévenir les porteurs",
        result:
          "Les passants s’écartent. Prévenus à temps, les porteurs rattrapent le chargement au pied de l’escalier.",
        effects: { reputation: 4, morale: 2 },
      },
    ],
  },
  "desert-markers": {
    title: "Les balises du désert",
    text: "Un guide d’Alubarna doit vérifier les cairns d’une piste avant de mener sa caravane. Le sable a recouvert les marques les plus basses.",
    choices: [
      {
        id: "survey",
        label: "Relever les cairns sur le terrain",
        result:
          "Vous retrouvez les cairns et marquez un détour sûr dans le sable. Le guide vous verse une part de sa prime.",
        effects: { energy: -12, skill: 8, coins: 18, reputation: 2 },
      },
      {
        id: "compare",
        label: "Comparer vos cartes à l’ombre",
        result:
          "Vous comparez vos relevés avec le guide et repérez les trois marques visibles depuis les terrasses de la ville.",
        effects: { skill: 4, morale: 4, reputation: 3 },
      },
    ],
  },
  "desert-banquet": {
    title: "Un banquet sous les lanternes",
    text: "Dans la cour des caravaniers, des habitants suspendent des lanternes pour accueillir les équipages de retour du désert. La cuisine et les musiciens se préparent.",
    choices: [
      {
        id: "prepare",
        label: "Cuisiner pour les caravaniers",
        result:
          "Vous servez les premiers plats. Les guides vous paient pour le service et vous gardent une place à leur table.",
        effects: { energy: -7, coins: 8, morale: 11, reputation: 7 },
      },
      {
        id: "listen",
        label: "Apprendre un air avec les musiciens",
        result:
          "Sous les lanternes, un musicien vous apprend le rythme que reprennent les caravaniers sur la piste.",
        effects: { morale: 8, skill: 3 },
      },
    ],
  },
  "drum-trail": {
    title: "Les piquets sous la neige",
    text: "Le vent a couché les derniers piquets du col. Une guide prépare le retour d’un groupe et cherche de nouveaux repères.",
    choices: [
      {
        id: "mark",
        label: "Rebaliser le col",
        result:
          "Vous replantez les piquets sur la ligne abritée du col. La guide vous montre comment espacer les repères et vous paie pour le balisage.",
        effects: { energy: -8, skill: 5, coins: 11 },
      },
      {
        id: "compare",
        label: "Comparer les croquis",
        result:
          "À couvert, vous comparez vos croquis et repérez une corniche assez large pour contourner les piquets couchés. La guide transmet le détour au groupe.",
        effects: { skill: 3, reputation: 3 },
      },
    ],
  },
  "drum-stove": {
    title: "Le poêle du refuge",
    text: "Au refuge, le feu baisse. Le gardien propose de payer qui ira chercher du bois sec. Il reste du bouillon pour les voyageurs.",
    choices: [
      {
        id: "fuel",
        label: "Raviver le poêle",
        result:
          "Vous remontez une brassée de bois depuis la remise. Le poêle réchauffe la salle et le gardien vous paie pour la corvée.",
        effects: { energy: -6, coins: 6, reputation: 5 },
      },
      {
        id: "warm",
        label: "Partager le bouillon",
        result:
          "Vous vous installez près des braises avec les autres voyageurs. Un bol chaud vous remet d’aplomb.",
        effects: { health: 7, morale: 4 },
      },
    ],
  },
  "drum-mail": {
    title: "Le courrier du versant",
    text: "Le traîneau postal attend une accalmie. Des lettres doivent encore descendre au hameau et les sacs des prochains relais sont mélangés.",
    choices: [
      {
        id: "deliver",
        label: "Porter le courrier",
        result:
          "Vous descendez les lettres au hameau malgré le vent de face. Le relais vous verse la prime de la tournée.",
        effects: { energy: -7, health: -3, coins: 14 },
      },
      {
        id: "sort",
        label: "Trier les sacs au refuge",
        result:
          "Vous apprenez à reconnaître les marques des relais et répartissez les sacs par destination. La postière vous paie pour le tri.",
        effects: { skill: 3, coins: 5 },
      },
    ],
  },
  "garden-ravine": {
    title: "Les caisses du ravin",
    text: "La pluie a emporté la passerelle du ravin. Deux porteurs attendent avec leurs caisses, tandis qu’un sentier remonte le long de l’eau.",
    choices: [
      {
        id: "haul",
        label: "Hisser les caisses à la corde",
        result:
          "Vous hissez les caisses jusqu’à la corniche. La corde vous râpe les mains, et les porteurs vous versent une part de leur paie.",
        effects: { energy: -9, health: -3, coins: 14 },
      },
      {
        id: "ford",
        label: "Repérer un gué en amont",
        result:
          "Vous remontez le sentier et notez où le courant faiblit. Les porteurs empruntent le gué avec vos indications.",
        effects: { skill: 4, reputation: 3 },
      },
    ],
  },
  "garden-tracks": {
    title: "Le passage de la harde",
    text: "D’immenses herbivores descendent vers le point d’eau. Depuis les rochers, la guetteuse du camp cherche à savoir où passe le dernier de la harde.",
    choices: [
      {
        id: "watch",
        label: "Observer la harde",
        result:
          "Vous contournez les rochers pour garder la harde en vue et relevez son passage. La guetteuse vous paie pour le relevé.",
        effects: { energy: -5, skill: 5, coins: 8 },
      },
      {
        id: "pause",
        label: "Laisser passer la harde",
        result:
          "Vous reprenez votre souffle à l’abri des arbres. La harde traverse à son rythme et la guetteuse rouvre le sentier à son départ.",
        effects: { energy: 5, reputation: 2 },
      },
    ],
  },
  "garden-camp": {
    title: "Les séchoirs du camp",
    text: "L’averse a couché les claies où le camp fait sécher ses provisions. L’intendante propose une paie pour les réparer. Le repas est déjà prêt.",
    choices: [
      {
        id: "repair",
        label: "Réparer les séchoirs",
        result:
          "Vous apprenez à lier les traverses et redressez les claies à temps pour sauver les provisions. L’intendante vous paie pour le travail.",
        effects: { energy: -7, skill: 3, coins: 13 },
      },
      {
        id: "meal",
        label: "Partager le repas",
        result:
          "Vous mangez sous l’auvent avec les équipes du camp. Le repas vous fait du bien et les récits de la journée vous changent les idées.",
        effects: { health: 6, morale: 4 },
      },
    ],
  },
  "water-seven-laguna": {
    title: "L’alerte à l’Aqua Laguna",
    text: "Les sirènes lancent un exercice avant la vague annuelle. Le chantier paie des renforts pour hisser les barques. Des familles cherchent les hauteurs.",
    choices: [
      {
        id: "winch",
        label: "Actionner le treuil",
        result:
          "Les bras en feu, vous hissez la dernière barque dans le hangar. La cheffe du chantier vous paie puis ferme les portes.",
        effects: { energy: -10, health: -2, coins: 16 },
      },
      {
        id: "guide",
        label: "Guider les familles",
        result:
          "Vous menez les familles par un escalier de service. À l’abri sur les hauteurs, elles partagent leur soupe chaude avec vous.",
        effects: { reputation: 6, energy: 5 },
      },
    ],
  },
  "water-seven-train": {
    title: "Le sifflet du train des mers",
    text: "Au premier coup de sifflet, deux sacs de courrier restent sur le quai. La postière offre une prime pour les charger. Un sac porte deux étiquettes.",
    choices: [
      {
        id: "load",
        label: "Charger les deux sacs",
        result:
          "Vous courez jusqu’au fourgon postal et faites signe au contrôleur de vérifier le second sac. La postière vous verse la prime.",
        effects: { energy: -7, coins: 12, reputation: 2 },
      },
      {
        id: "sort",
        label: "Vérifier la destination",
        result:
          "En comparant les tampons, vous repérez un sac destiné au prochain train. La postière vous paie pour le tri et vous montre les codes des gares.",
        effects: { skill: 4, coins: 5 },
      },
    ],
  },
  "water-seven-yagara": {
    title: "Le Yagara du marché",
    text: "Un marchand paie le double pour une livraison express à dos de Yagara. Un canal étroit coupe droit vers le marché. Le grand canal est plus calme.",
    choices: [
      {
        id: "shortcut",
        label: "Prendre le passage étroit",
        result:
          "Vous vous baissez à chaque pont en calant la cargaison. Le Yagara débouche au marché avant la foule et le marchand paie la course.",
        effects: { energy: -6, skill: 3, coins: 10 },
      },
      {
        id: "drift",
        label: "Suivre le grand canal",
        result:
          "Le courant vous porte jusqu’aux étals. Vous reprenez votre souffle et le marchand vous donne la moitié du prix pour le trajet lent.",
        effects: { energy: 6, coins: 5 },
      },
    ],
  },
};
