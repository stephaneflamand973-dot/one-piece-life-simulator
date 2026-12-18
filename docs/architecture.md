# Architecture technique

## Composants et responsabilités

| Composant                          | Responsabilité                                                                                                   | Dépendances                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Configuration                      | Saisir la graine, le climat, la difficulté et le rythme.                                                         | Contrat TypeScript du monde                                     |
| Création                           | Éditer tous les champs du personnage, choisir un mode et gérer les verrous et les tirages.                       | Contrat TypeScript du personnage et générateur pseudo-aléatoire |
| Moteur · `src/sim/`                | Créer une partie, appliquer les activités et voyages, avancer le calendrier et résoudre les événements.          | TypeScript pur                                                  |
| Tableau de bord · `src/Voyage.tsx` | Présenter lieu, date, activités, statistiques, événements et journal. Transmettre les choix du joueur au moteur. | React et API du moteur                                          |
| Sauvegarde                         | Charger et écrire la partie via le stockage du navigateur. Sérialiser, exporter et importer les données JSON.    | API du navigateur et garde du contrat de simulation             |
| Vérification                       | Exercer les règles isolément et les parcours principaux dans Chromium.                                           | Vitest et Playwright                                            |

`WorldConfig` transporte la graine, le climat, la difficulté et le rythme. `Character` transporte le nom, l’âge, les pronoms, l’origine, la carrière, le tempérament, l’ambition et l’apparence. `GameState` réunit la configuration, le personnage, le jour et l’heure, les statistiques, l’identifiant de l’île courante, les îles accessibles, le journal et l’événement en cours.

## Flux du jeu

```mermaid
flowchart LR
    W[Configuration et personnage] --> M[Moteur TypeScript]
    I[Activité, voyage ou décision] --> M
    M --> S[État de partie]
    S --> T[Tableau de bord React]
    S --> P[Sauvegarde JSON]
    P --> V[Validation à la lecture]
    V --> S
```

Le moteur reçoit l’état courant et une action. Il renvoie l’état résultant. Il utilise un état pseudo-aléatoire déterministe pour produire les résultats et les événements. Le calendrier du jeu découle des actions et il reste indépendant de l’horloge de la machine. Les capacités du personnage et ses ressources sont modifiées par les transitions du moteur.

Le stockage est un adaptateur du frontend. L’export contient l’état nécessaire à la reprise de la simulation. La validation à la lecture protège les composants contre une structure inconnue ou des valeurs hors contrat. Les incompatibilités de format doivent être signalées avant remplacement de la partie courante.

## Navigation dans le carnet

`Voyage.tsx` assemble les vues Escale, Carte, Port, Équipage et Journal. `useVoyageView.ts` sélectionne la vue et sa sous-rubrique à partir de l’ancre de l’URL, ouvre le titre ciblé et y place le focus. La plupart des panneaux restent montés pour conserver les choix d’interface lors des changements de vue. La navigation, le retour navigateur et le rechargement utilisent la même logique. La sauvegarde JSON conserve la progression du jeu.

`VoyageMap.tsx` présente le lieu actuel, les départs directs et les autres escales à partir des règles de déplacement du moteur. Les routes spéciales ouvrent leur panneau depuis la carte. Le carnet garde les rencontres accessibles depuis les autres vues et affiche les ressources essentielles près de la barre de navigation quand le récapitulatif quitte l’écran.

Une nouvelle fonctionnalité s’intègre au parcours décrit dans la règle d’or UI/UX. Sa décision, ses coûts, ses blocages et sa reprise doivent être vérifiés au clavier et sur un écran mobile étroit. [Règle d’or UI/UX](../AGENTS.md#règle-dor-uiux)

`voyageShortcut.ts` traduit les étapes calculées par le moteur en une seule suggestion de route pour Escale. Le choix du joueur reste libre. Le raccourci du repos et celui du début de l’escale pointent vers la même ancre. Une récupération demandée depuis la carte conserve la cible de retour dans l’URL, y compris après rechargement.

`src/sim/water-seven.ts` propose le relevé et les interventions du chantier. `WaterSevenRoutes.tsx` affiche leurs coûts et transmet le choix. `costs.ts` et `navigation.ts` appliquent l’aménagement au même plan de voyage que celui utilisé par les prévisions. Le journal conserve les interventions et les effets en mer.

`src/sim/powers.ts` expose les conditions et les transitions des pouvoirs. `powerEffects.ts` définit les variantes locales et les gains utilisés par les activités et les duels. `Powers.tsx` s’ouvre depuis l’escale, l’équipage et le duel. Ce panneau se ferme entièrement quand on le quitte pour éviter de conserver une confirmation de fruit en attente. L’ancre `#powers-haki-title` ramène à la séance après un repos, même si le jeu a été rechargé.

## Outils et intégration

La distribution est statique et construite avec Vite sous Node.js 24 LTS. React gère les écrans et les entrées. TypeScript valide leurs contrats avec le moteur. ESLint et Prettier couvrent le code et son format. Vitest exerce les transitions et Playwright les parcours sur ordinateur et mobile émulé.

Les instructions opérationnelles restent dans le dépôt. La conversation Codex principale arbitre les interfaces, relit les changements, lance les vérifications et conserve la trace de l’intégration. Le [journal des décisions](decisions.md) garde la raison des choix structurants.
