# ONE PIECE — LIFE SIMULATOR

## Travail du studio

La conversation principale est l’unique point de contact humain. L’agent principal comprend la demande, tranche les décisions courantes, découpe le travail si nécessaire, vérifie les résultats intégrés et rend compte à l’utilisateur. Le dépôt GitHub porte l’état durable du projet, les décisions et les validations utiles au prochain intervenant.

Avant une mission, vérifier la branche, l’état de Git, les instructions les plus proches des fichiers concernés et les commandes disponibles. Utiliser le checkout prévu par la tâche Cloud. Chaque tâche Cloud dispose de son propre environnement isolé. Créer un worktree uniquement à la demande de l’utilisateur.

Déléguer à de véritables sous-agents Codex uniquement quand leur expertise ou des travaux indépendants améliorent concrètement la mission. Les huit rôles sont des choix, sans obligation de tous les activer. Donner à chaque sous-agent un objectif, un périmètre, la liste des fichiers à lire ou à modifier, les contraintes, les dépendances, un livrable et une validation attendue. Attribuer une zone d’écriture à une seule personne à la fois et garder les revues en lecture seule par défaut. Les sous-agents rendent compte à l’agent principal et lui signalent les conflits ou blocages.

L’agent principal relit les changements, exécute les validations pertinentes sur le résultat intégré et indique les résultats, décisions ouvertes et limites. Une demande de revue ou un rapport spécialisé ne vaut pas exécution ou validation. Consigner dans le dépôt ce qui doit rester accessible au projet.

Demander une autorisation explicite avant toute dépense supplémentaire, publication publique, permission sensible ou action destructive. Un push ou une PR suit la mission et les autorisations données. La fusion dans `main` reste une décision humaine explicite.

## Développement

### Règle d’or UI/UX

La fluidité du jeu passe avant l’ajout d’une fonctionnalité. Avant de coder, définis où le joueur la trouvera, quel choix il fera, quelles informations il lui faut avant d’agir et comment il reprendra son parcours après l’action. Utilise les vues du carnet et leurs sous-rubriques existantes chaque fois qu’elles correspondent au besoin. Affiche d’abord la prochaine décision utile et rends les détails secondaires accessibles à la demande.

Pour chaque livraison, joue le parcours depuis l’interface et vérifie aussi un parcours voisin. Contrôle un écran mobile étroit et un affichage ordinateur, les zones tactiles, le clavier, le focus, les motifs de blocage et le retour après rechargement. Documente la vérification et corrige toute difficulté de navigation reproduite dans le périmètre de la fonctionnalité avant de la déclarer terminée.

Le jeu est un sandbox RPG original pour navigateur, jouable sur ordinateur et smartphone. Garder la simulation TypeScript indépendante de React et des API du navigateur. Définir les règles, transitions et données du moteur de façon testable et prévoir une graine ou une horloge contrôlable lorsque ces entrées influencent la simulation.

Garder le frontend autonome. La persistance locale doit permettre l’export et l’import de sauvegardes versionnées, avec validation avant remplacement de l’état. Le démarrage et le jeu de base doivent fonctionner sans serveur distant, service payant ou API externe obligatoire.

Utiliser les commandes déclarées par le projet. Si aucun manifeste n’existe, l’initialisation de l’application relève d’une mission de développement dédiée. Les rôles, la procédure et leurs modalités de vérification figurent dans [le guide Codex](docs/codex.md).

Pour les missions de jeu autonome, reprendre le [registre des playtests](docs/playtests.md) et utiliser la compétence `playtest-loop`. Consigner les incidents reproduits et le prochain parcours avant de terminer un cycle.
