# Décisions techniques

## ADR-001 · Frontend autonome

La première version est une application statique construite avec React, TypeScript et Vite. Le navigateur exécute la simulation et conserve les parties. Ce choix réduit les prérequis, permet le développement local et évite une dépendance d’exécution à un compte ou à une API externe.

## ADR-002 · État sérialisable et commandes pures

Le moteur TypeScript est indépendant des composants React. Une action consomme un état et produit un nouvel état. La graine et la progression pseudo-aléatoire font partie des données de simulation. Une même séquence de commandes peut ainsi être reproduite dans un test ou à partir d’une sauvegarde.

## ADR-003 · Temps déclenché par le joueur

Les activités, voyages et décisions alimentent la progression temporelle définie par le moteur. Cette cadence rend les conséquences contrôlables et facilite les tests de changement de jour. Le jeu peut être quitté pendant une décision et repris depuis sa sauvegarde.

## ADR-004 · Sauvegarde navigateur et transfert JSON

La sauvegarde locale permet une reprise rapide. L’export JSON donne au joueur un fichier qu’il peut conserver et déplacer. Le format versionné et la validation à l’import encadrent les évolutions futures. La disponibilité du stockage dépend du navigateur et de l’origine utilisée.

## ADR-005 · Studio Codex avec intégration centrale

Une conversation principale porte les arbitrages, l’intégration et la communication. Les tâches parallèles sont confiées à de vrais sous-agents quand les périmètres et les dépendances le permettent. Les profils spécialisés et les Skills décrivent des configurations disponibles. Le journal des missions et les rapports rendent compte des exécutions effectives.

## ADR-006 · Périmètre et univers originaux

La première boucle porte sur la création du personnage, les activités, les voyages, les événements et la reprise de partie. Les lieux, personnages et contenus narratifs sont originaux. Les règles plus vastes de carrière, de combat et de progression restent des extensions du moteur.

## ADR-007 · Relations propres aux ports

L’identité du contact dépend de l’île. Le moteur conserve la confiance et les jours d’utilisation par île. Un coup de main fait gagner un point de confiance, au plus une fois par jour de jeu. Le service correspondant est accessible à deux points et devient plus efficace à quatre. Il a sa propre limite quotidienne. Le jour d’utilisation est celui du début de l’action, y compris si elle se termine après minuit. Ce coût temporel fait du service un choix d’escale et permet de reconstituer la même partie à partir de la graine et des décisions du joueur. Les sauvegardes sans données de relation démarrent chaque lien à zéro.

## ADR-008 · Météo au départ et choix de traversée

La météo du large dépend de la graine, du jour, du port de départ, de la destination et du climat configuré. Le calcul peut être refait sans modifier le tirage des événements ni ajouter de champ à la sauvegarde. La côte conserve les coûts des traversées habituelles et sert de référence aux marchés et aux offres de fret. Au large, le temps économisé, le supplément d’énergie et les pertes de santé annoncées suivent la prévision du port. La carte compare le temps restant avant l’échéance à la traversée et à l’heure de remise. Le joueur peut encore rencontrer un événement dont la résolution prend du temps.

## ADR-009 · Duel sportif au temps de jeu

Un duel dure trois manches au plus. Les intentions du partenaire sont déterminées par la graine, le port, le jour d’inscription et la manche, indépendamment du tirage des événements. Le duel utilise l’emplacement de rencontre en cours pour bloquer les autres activités jusqu’à la fin ou au retrait. L’inscription puis chaque choix font avancer le calendrier et peuvent réduire la marge d’un fret en cours. Un joueur peut se retirer même sans énergie. La sauvegarde suit le score, la manche et le jour d’inscription sans modifier le format des parties antérieures.

## ADR-010 · Dons liés à l’exploration

Port-Écume compte comme première île. Une escale sur une autre île ouvre les dons. Le choix fait avancer l’horloge et peut être renouvelé une fois par jour. Changer de don conserve la date du dernier usage, ce qui empêche de cumuler les bonus le même jour. Le Souffle des alizés modifie le coût réel de la première traversée qui l’utilise, par la côte ou au large. Il se consomme au départ, même si la traversée se termine après minuit. Les dons actifs passent par les mêmes transitions temporelles et la même validation de sauvegarde que les activités.

## ADR-011 · Carrière Pirate et navigation à East Blue

Le pavillon est une progression optionnelle de la carrière Pirate. Les expéditions augmentent une prime qui sert à calculer le risque de patrouille à la prochaine traversée. La prime est séparée des ressources de la bourse. Le moteur vérifie l’équipage, les dates et le montant à l’import. Une rencontre de patrouille utilise le même calendrier que les autres événements. Loguetown occupe une place fixe dans la génération des nouvelles parties Pirate pour les ancrer dans East Blue. Les cartes des parties existantes sont conservées pour préserver les contrats et les escales déjà jouées. [Intégration de l’univers](one-piece-universe.md)

## ADR-012 · Passage régional et Log Pose

Le relevé de Loguetown ajoute cette escale à la carte existante sans déplacer de port. L’entrée dans Grand Line est possible depuis Loguetown après confirmation. Le passage est à sens unique et exige de libérer le fret, puisque sa destination pourrait rester en East Blue. Au Cap des Jumeaux, le Log Pose se règle d’après l’heure d’arrivée et le calendrier de la partie. Les ports de Grand Line sont ajoutés en fin de carte pour préserver les indices de marché existants. L’horloge du Log Pose et les ports visités sont conservés dans la sauvegarde. La liaison balisée Whisky Peak–Cap permet le commerce des deux côtés du premier tronçon.

## ADR-013 · Escales contiguës dans le Paradis

Le relevé du cap à Whisky Peak ajoute Little Garden à la carte et ouvre sa liaison après huit heures de jeu. Le joueur peut avancer l’horloge par ses activités, y compris repartir vers le Cap. Les routes ouvertes restent mémorisées. L’Eternal Pose de la mission originale à Little Garden rend Drum immédiatement accessible depuis cette escale. Les traversées directes, les offres de fret et les comparaisons de marché utilisent les mêmes liaisons de port à port. Les deux destinations sont ajoutées à la carte au fil du jeu. Leurs champs de sauvegarde sont optionnels pour préserver la partie 0.10.0.

## ADR-014 · Traversée terrestre et heure de départ

L’ouverture de la route depuis Drum puis le choix des préparatifs à Nanohana ajoutent successivement Nanohana et Alubarna à la carte. La liaison terrestre applique le rythme et la difficulté de la partie. Le supplément de chaleur est évalué à l’heure de départ, de 06 h à 17 h incluses. La prévision, le délai de fret et le calcul des débouchés utilisent les coûts du trajet en caravane. La Marine et le Souffle des alizés restent réservés aux traversées maritimes. Les champs d’Alabasta sont optionnels pour permettre la reprise des parties 0.11.0.

## ADR-015 · Bifurcation depuis Nanohana

La première visite d’Alubarna ouvre une mission de relevé à Nanohana. Jaya rejoint la fin du catalogue pour préserver les cours des marchés existants. La liaison se fait par la mer depuis Nanohana. Alubarna reste desservie par la caravane. Le fret, le marché et la carte utilisent les mêmes liaisons. Deux indices indépendants et sauvegardés peuvent être recueillis dans l’ordre choisi. La récompense du dossier complet est accordée lors de l’obtention du deuxième indice.

## ADR-016 · Ascension et retour depuis Skypiea

La traversée céleste part de Jaya après l’enquête et la préparation. Deux fenêtres quotidiennes découlent de l’heure de jeu. L’attente avance exactement jusqu’au prochain créneau. Le fret maritime doit être libéré à Jaya avant l’ascension, et la descente ne demande aucune pièce. Les transitions du ciel ne tirent pas d’événement maritime. Le premier passage ajoute Skypiea à la fin de la carte. La préparation et le relevé sont sauvegardés, et les anciens états ignorent ces champs tant que le joueur ne poursuit pas cette route.

## ADR-017 · Organiser l’interface autour des décisions de jeu

Le carnet sépare cinq intentions de jeu. Escale rassemble les actions courantes. Carte présente les départs directs et les routes en cours d’ouverture. Port regroupe Contacts, Contrats et Marché. Équipage présente Carrière, Pavillon, Dons, Pouvoirs et Duel. Journal conserve l’historique. Une ancre ouvre directement la vue ou sous-vue correspondante et restaure le choix au rechargement. La rencontre et son raccourci restent accessibles depuis toute vue. Les panneaux masqués gardent leurs sélections pendant la navigation.

## ADR-018 · Une amélioration de navire à Water Seven

La carte ajoute Water Seven après le relevé de Skypiea et le retour à Jaya. Seule la liaison maritime avec Jaya autorise le voyage et le fret. Le chantier accueille toutes les carrières. Il applique un seul aménagement à la fois et permet de le remplacer au prix affiché. La coque absorbe jusqu’à quatre points de perte de santé dus à la météo au large. Le gréement retire quatre points du coût maritime de base, puis les alizés s’appliquent dans la limite de l’énergie restante. La caravane et le passage céleste conservent leurs propres règles.

Les nouveaux champs `waterSevenCharted` et `waterSevenRefit` de `grandLine` sont facultatifs. Le validateur exige le relevé pour la route et une visite pour l’aménagement. Les anciennes parties gardent la même version de sauvegarde.

## ADR-019 · Un fruit permanent et deux techniques cumulables

Toute carrière peut suivre les deux voies. L’observation et l’armement s’apprennent dans cet ordre sur deux jours de départ différents. La séance peut franchir minuit. Les actions respectent le rythme et la difficulté du monde. Les Dons de l’Aube conservent leur limite quotidienne indépendante.

L’état facultatif `powers` mémorise le fruit et le niveau du Haki avec le jour de la dernière séance. Le validateur contrôle les visites requises, le nombre minimal d’actions et la chronologie. Les anciennes sauvegardes restent au format 1. Les libellés de rencontre enregistrés restent stables. Le moteur déduit du fruit le geste proposé, ses conséquences et son texte au moment de la décision. Le même calcul alimente la prévision et la résolution.
