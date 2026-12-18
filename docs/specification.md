# Cahier des charges · ONE PIECE — LIFE SIMULATOR

## Expérience visée

Un jeu de rôle de vie maritime sur navigateur, en français. Le joueur configure son monde, façonne son personnage, puis mène sa vie d’île en île. Une séance doit offrir un cycle complet de décision, conséquence et reprise de partie sur ordinateur et smartphone.

La première version utilise des îles, des personnages et des événements originaux. Elle privilégie les choix quotidiens et leurs conséquences sur la vie du personnage. Les affrontements tactiques, les systèmes de pouvoirs et les carrières longues sont des sujets d’extension.

## Périmètre de la première version

| Capacité               | Comportement attendu                                                                                                                                    | Critère d’acceptation                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Configuration du monde | Choisir une graine, un climat, une difficulté et un rythme.                                                                                             | Les paramètres sont visibles avant le départ et conservés dans la partie. Les paramètres qui concernent la simulation ont un effet observable.                          |
| Création du personnage | Proposer plusieurs modes de création et laisser modifier le nom, l’âge, les pronoms, l’origine, la carrière, le tempérament, l’ambition et l’apparence. | Chaque valeur peut être relue et modifiée avant de commencer. La partie reprend le personnage affiché.                                                                  |
| Tirages et verrous     | Proposer un tirage global et un tirage partiel. Chaque champ de personnage a son propre verrou.                                                         | Les champs verrouillés restent intacts pendant un tirage. À configuration et suite d’actions identiques, les tirages donnent les mêmes résultats.                       |
| Temps et ressources    | Faire avancer les jours et les heures lors des actions. Suivre la santé, l’énergie, le moral, la compétence, la réputation et les pièces.               | Une action réussie change l’état de la partie. Les nouveaux états, les effets et les blocages sont lisibles.                                                            |
| Activités et voyage    | Travailler, s’entraîner, explorer, se reposer, commercer et voyager entre des îles.                                                                     | Les activités ont des coûts ou des effets propres. Les destinations et les conditions pertinentes sont indiquées avant de voyager.                                      |
| Événements             | Générer des rencontres et proposer des choix qui modifient la partie.                                                                                   | Une décision résout l’événement. Le journal conserve une trace de ce qui s’est produit.                                                                                 |
| Sauvegarde             | Reprendre une partie dans le navigateur, exporter une sauvegarde JSON et la réimporter.                                                                 | Le rechargement préserve la progression. Un fichier invalide est refusé avec un retour exploitable.                                                                     |
| Interface              | Offrir une création guidée et un tableau de bord soigné.                                                                                                | Les commandes essentielles sont utilisables au clavier et sur écran étroit. La lecture des statistiques et les choix d’événements restent accessibles aux deux tailles. |

## Progression des pouvoirs

Le joueur peut terminer une traversée sans avoir choisi de fruit. La découverte d’un fruit affiche son effet, une situation où l’utiliser, son coût et les conséquences définitives du choix. Annuler préserve le calendrier et les statistiques. L’apprentissage du Haki est indépendant du fruit et modifie les gestes du duel. Les prévisions, les bilans et la partie restaurée doivent refléter les mêmes règles.

## Contraintes

- Application frontend autonome. La boucle de jeu et la sauvegarde fonctionnent sans API obligatoire, base de données distante ou abonnement.
- Règles de simulation indépendantes de React et du stockage navigateur.
- Génération et transitions reproductibles par une graine et une suite d’actions.
- Le stockage local est lié au navigateur et à l’origine du site. L’export JSON sert à conserver ou transférer la progression.
- Les évolutions de périmètre et les résultats exécutés sont suivis dans le [registre des tâches](tasks.md) et les rapports de tests.

Ce cahier des charges s’appuie sur les exigences consultables dans la conversation et sur les décisions consignées dans ce dépôt.
