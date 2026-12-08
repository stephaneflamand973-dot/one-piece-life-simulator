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
