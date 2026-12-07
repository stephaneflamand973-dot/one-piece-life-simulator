# Registre des playtests

Ce registre suit les parties jouées via l’interface. Les suites automatisées et les contrôles de compilation sont détaillés dans le [rapport de tests](tests.md). La [procédure de playtest](../.agents/skills/playtest-loop/SKILL.md) permet de reprendre la boucle depuis le dernier point de reprise.

## Sessions observées

Inscrire une ligne après une partie effectivement jouée. Identifier précisément le matériel, le navigateur et le mode de vérification. Une émulation Chromium ou WebKit représente un environnement de test distinct d’un iPhone physique.

| Session          | Révision servie  | Cible et navigateur                                       | Profil, graine et réglages                                 | Parcours joué                                                                                 | Résultat et preuve                                                                                                                                                                                                     |
| ---------------- | ---------------- | --------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 · 7 déc. 2026 | 0.1.0 puis 0.1.1 | Chromium, iPhone SE émulé à 320 × 568, clavier et tactile | Première visite, réglages par défaut et graine Marée verte | Création, changement d’étape, verrouillage, départ, nouvelle création puis retour à la partie | Le bouton Suivant gardait le focus et Tab quittait les champs. Le nom saisi disparaissait au rechargement et au retour au carnet. Tests de rejeu sur Chromium ordinateur et Pixel 7.                                   |
| 02 · 7 déc. 2026 | 0.1.0 puis 0.1.1 | Chromium ordinateur et Pixel 7 émulé à 390 × 844          | Explorateur prudent, atlas-52, rude, survie, rapide        | Cinq activités, trois choix d’événements, deux traversées, récupération et reprise            | Le repos a rendu 44 points d’énergie et débloqué l’exploration. Les bilans étaient hors champ. Après correction, chaque bilan était visible au point d’action et le clavier restait dans la carte après une traversée. |
| 03 · 7 déc. 2026 | 0.1.2            | Chromium, iPhone SE émulé à 320 × 568                     | Première partie, AUBE-271                                  | Comparer les activités et se reposer pour vérifier la prévision                               | Le travail annonce 19 à 30 pièces. Le repos annonce puis rapporte 17 points d’énergie. Aucun débordement horizontal. Sur cet écran, 1 109 px séparent le premier bouton d’activité et la carte.                        |
| 04 · 7 déc. 2026 | 0.1.3            | Chromium, iPhone SE émulé à 320 × 568, tactile et clavier | Nouvelle partie, AUBE-271                                  | Carte, première traversée, journal et retour aux activités                                    | Les trois raccourcis restent accessibles pendant le défilement. Le titre ciblé reçoit le focus, reste visible et précède les commandes au clavier.                                                                     |
| 05 · 7 déc. 2026 | 0.1.3 puis 0.1.4 | Chromium, iPhone SE émulé à 320 × 568                     | Cartographe, AUBE-271                                      | Port-Écume → Relais du Souffle → Port-Écume et rechargement                                   | Relais du Souffle se présentait comme une île jamais visitée. Le rejeu montre « Déjà visitée » et deux îles découvertes sur cinq après rechargement.                                                                   |

## Parcours candidats

Ces parcours orientent les prochaines sessions. Le statut se lit dans le registre des sessions.

| Profil de joueur                        | Objectif de jeu                                                                                                      | Points à observer                                                                                                                                                                                          |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nouveau joueur sur smartphone           | Ouvrir le jeu, créer un personnage via un mode guidé, partir et jouer une activité.                                  | Lecture et navigation au pouce, visibilité des commandes, défilement, clavier virtuel, compréhension du premier retour d’action.                                                                           |
| Joueur qui veut maîtriser la génération | Configurer le monde, éditer le personnage, verrouiller des champs et essayer les tirages global et partiel.          | Compréhension des différences entre modes, stabilité des champs verrouillés, reproductibilité sur une deuxième création.                                                                                   |
| Explorateur                             | Examiner les destinations, traverser, explorer puis décider lors d’une rencontre.                                    | Coûts et blocages compréhensibles, temps qui avance, conséquences dans les statistiques et le journal.                                                                                                     |
| Joueur prudent                          | Tester une configuration difficile, dépenser de l’énergie et tenter de récupérer assez pour reprendre les activités. | Alternatives visibles quand des ressources manquent, cohérence des coûts, récupération possible et rythme satisfaisant.                                                                                    |
| Joueur qui revient                      | Continuer une partie après rechargement, exporter puis reprendre via l’import dans un profil de test distinct.       | Progression restaurée et suite jouable, retour exploitable pour un fichier invalide.                                                                                                                       |
| Joueur sur iPhone                       | Faire une création et une activité via Safari sur iPhone physique si cet accès existe.                               | Portrait, paysage, gestes, zones accessibles autour de l’encoche et du clavier, persistance après retour dans l’onglet. À défaut, observer le parcours en WebKit ou en émulation et qualifier le résultat. |

## Incidents

| ID    | Priorité | Session et preuve                                   | Résumé                                                                                    | État    | Correction et nouvelle vérification                                                                     |
| ----- | -------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| PT-01 | Élevée   | 01, nom modifié et verrouillé                       | Le brouillon disparaît au rechargement ou après un aller-retour vers la partie existante. | Corrigé | Brouillon local distinct de la sauvegarde. Étape, graine, champs et verrous restitués.                  |
| PT-02 | Élevée   | 01, Suivant au clavier puis Tab                     | Le focus reste en bas et saute les contrôles de la nouvelle étape.                        | Corrigé | Focus sur le titre, puis Tab atteint les options.                                                       |
| PT-03 | Moyenne  | 01, mesure à 320 px                                 | Commandes de tirage et de verrouillage de 40 × 40 px.                                     | Corrigé | Boutons agrandis à 44 × 44 px et contrôlés sur deux profils.                                            |
| PT-04 | Élevée   | 02, actions puis traversées sur Pixel 7             | Conséquences hors champ et focus perdu à l’arrivée sur une île.                           | Corrigé | Bilan près de l’action, journal conservé et focus à l’arrivée.                                          |
| PT-05 | Moyenne  | 02, travail, entraînement, repos et commerce        | Les coûts précèdent la décision. Les bénéfices sont découverts après l’action.            | Corrigé | Fourchettes de salaire, effets plafonnés et probabilité d’événement vérifiés.                           |
| PT-06 | Moyenne  | 03, iPhone SE émulé, 1 109 px du travail à la carte | Consulter la carte puis revenir aux activités demande un long défilement.                 | Corrigé | Raccourcis conservés à l’écran et parcours Carte → Journal → Activités rejoué au toucher et au clavier. |
| PT-07 | Moyenne  | 05, retour au port et rechargement                  | Les destinations déjà visitées se confondent avec les nouvelles.                          | Corrigé | La carte indique les visites et le total. La raison d’un blocage commun est affichée une seule fois.    |

### Fiche à utiliser pour une observation

- ID, date et révision servie.
- Cible, navigateur, appareil ou émulation, dimensions utiles et méthode d’entrée.
- Profil de joueur, graine, réglages, écran de départ et sauvegarde de test si nécessaire.
- Étapes effectuées via l’interface, résultat obtenu, résultat attendu et fréquence de reproduction.
- Conséquence pour le joueur et priorité retenue.
- Capture, trace ou chemin vers le rapport, si disponible.
- Correctif, contrôles exécutés, nouvelle révision servie et résultat du parcours rejoué.

## Point de reprise

La 0.1.3 est déployée sur GitHub Pages. La 0.1.4 conserve les repères de visite après rechargement. Elle passe 15 tests Vitest et 20 tests Playwright sur Chromium. Reprendre par une longue exploration et vérifier la variété des rencontres. Safari sur iPhone physique reste à couvrir.
