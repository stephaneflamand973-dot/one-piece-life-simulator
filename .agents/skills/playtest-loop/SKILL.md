---
name: playtest-loop
description: Jouer à ONE PIECE — LIFE SIMULATOR depuis son interface, reproduire et corriger les problèmes observés, puis vérifier la version corrigée. Utiliser pour un playtest autonome, un contrôle mobile réel ou émulé et une boucle d’amélioration du jeu.
---

Avant de développer une fonctionnalité, appliquer la règle d’or UI/UX d’`AGENTS.md`. Décrire son entrée dans le carnet, l’information nécessaire pour décider, le retour après l’action et la reprise sur mobile. L’intégrer à une vue existante lorsque le joueur s’attend à l’y trouver.

## Reprise après une interruption

Commencer par le **Point de reprise** du registre des playtests. Vérifier la branche, les changements présents et le dernier commit avec `git status --short --branch` et `git log -1`. Comparer la version de travail à la dernière version déployée avant de répéter un build, un test ou une publication. Si un test a été interrompu, vérifier son résultat et sa date sur la révision concernée avant de le relancer ou de le déclarer réussi.

Conserver dans Git la version, les étapes de reproduction, le résultat des contrôles et la prochaine action. Identifier la sauvegarde de test par son lieu, sa progression et son parcours de création. Si le fichier local est absent, repartir de la création ou d’un scénario Playwright existant qui conduit au même point via l’interface. Utiliser une nouvelle session de navigateur pour les comparaisons entre versions.

Quand deux lancements Playwright se chevauchent, donner à chacun son dossier avec `--output` et un chemin temporaire propre. Playwright vide son dossier au démarrage et pourrait effacer les traces d’une exécution voisine.

## Cycle de jeu

1. Lire `AGENTS.md`, `docs/playtests.md` et les instructions de la tâche. Identifier la branche, les changements existants, la version testée, l’adresse privée autorisée et les navigateurs réellement disponibles. Si aucune version privée n’est accessible, lancer le jeu localement suivant le README. Préserver les parties existantes en utilisant un profil de test séparé.
2. Choisir un profil de joueur et un objectif. Partir d’un écran qu’un joueur peut atteindre dans les mêmes conditions. Jouer avec les commandes visibles, y compris les parcours de menu, la création, les activités, les décisions et les sauvegardes. Une automatisation de navigateur peut cliquer, saisir, défiler et utiliser les sélecteurs accessibles comme un joueur. Les observations peuvent inclure captures, console et réseau. L’accès direct aux fonctions du moteur, l’injection d’état ou de données dans le stockage, le contournement de l’interface et la préparation de sauvegardes artificielles ne comptent pas comme des playtests. Un scénario de reprise utilise une sauvegarde créée par le jeu.
3. Couvrir plusieurs profils de joueur et varier graine, difficulté, rythme, type d’écran et méthode d’entrée selon les risques. Quand un iPhone physique avec Safari est accessible, y vérifier les gestes et le parcours mobile. Qualifier séparément un test WebKit, un profil émulé et une session réelle sur iPhone. Consigner ce qui a été réellement utilisé.
4. Consigner les observations reproductibles dans `docs/playtests.md`. Donner à chaque incident un identifiant, la version, le contexte, les étapes visibles, le résultat et l’attendu. Confirmer l’incident depuis le même point de départ avant de choisir une correction. Classer d’abord les pertes de progression, les blocages puis les difficultés fréquentes, l’équilibrage et la finition.
5. Corriger la cause prioritaire dans le périmètre autorisé. Confier une observation ou un correctif indépendant à un véritable sous-agent si cela apporte un bénéfice, avec fichiers et critères de vérification. Vérifier les changements intégrés avec les commandes pertinentes du projet. Rejouer le parcours défaillant et un parcours voisin depuis l’interface. Ajouter une régression automatisée lorsque les tests existants ne la couvrent pas.
6. Recompiler et actualiser la version de jeu sur la cible autorisée si la mission inclut cette actualisation. Vérifier la révision servie et refaire une action représentative sur cette cible. Consigner séparément les résultats locaux et ceux de la cible. Suivre `AGENTS.md` et les autorisations de la mission pour GitHub, les aperçus et les déploiements.
7. À la fin de chaque cycle, écrire un point de reprise avec la version, ce qui a été joué, ce qui est corrigé et vérifié, les incidents ouverts et le prochain parcours à lancer. Démarrer le cycle suivant tant qu’une action utile entre dans la mission et que la session peut l’exécuter. À l’arrêt demandé, à une limite d’exécution ou à un blocage externe, laisser un point de reprise concret. La reprise se fait lors d’une session active qui invoque ce Skill.
