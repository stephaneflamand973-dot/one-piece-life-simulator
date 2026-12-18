# Rapport de tests

## Validation de la 0.16.0

La campagne générale sur Vite a réussi ses 100 exécutions Playwright sur Chromium ordinateur et mobile. Les trois variantes de rencontre et la disposition de l’équipage à 390 px ont ensuite été contrôlées dans la compilation de production. La nouvelle compilation depuis les sources intégrées donne des fichiers identiques à ceux des contrôles ciblés. TypeScript, Vite, ESLint et Prettier ont réussi.

Le 18 décembre 2026, 149 tests Vitest ont réussi. Ils couvrent les conditions de découverte, l’unicité du fruit, les effets prévus et réels sur les activités, les trois variantes de Water Seven, le sauvetage et la reprise des sauvegardes. Une séance commencée avant minuit compte pour le jour de départ. Le seuil du duel est testé en Histoire, Équilibré et Survie.

Sur la compilation Pages servie localement, les 16 exécutions ciblées des scénarios Pouvoirs, Dons, Duel et carrière Pirate ont réussi sur Chromium ordinateur et mobile. Le scénario Pouvoirs part de la création d’un Cartographe, rejoint Water Seven, compare la dépense au travail, reprend après repos et restaure un export après le duel. Deux exécutions supplémentaires ont suivi le même parcours de pouvoirs depuis l’export 0.15.0 d’un Pirate déjà à Water Seven.

Les [sessions 68 à 72](playtests.md) détaillent le jeu au toucher à 320 × 568 et 390 × 844 et au clavier à 1280 × 800. Les commandes de confirmation mesurent au moins 44 px de haut et restent accessibles entre les deux barres à 320 px. Aucun débordement horizontal ni erreur JavaScript sur ces parcours. Le réseau Cloud a refusé le téléchargement de WebKit avec un code HTTP 403. Safari sur iPhone physique reste à couvrir.

Trois sous-agents ont fourni le moteur d’acquisition, le panneau des pouvoirs et le scénario Playwright. Leur session s’est interrompue avant la fin des vérifications. Une quatrième délégation a revu le moteur, contrôlé dix anciennes sauvegardes et identifié le seuil incorrect pour la feinte. L’intégration centrale a reproduit ce blocage, corrigé la règle, ajouté les variantes locales et rejoué les parcours.

## Validation de la 0.15.0

La campagne générale sur Vite a réussi les 96 exécutions prévues à son lancement, sur Chromium ordinateur et mobile. Le cas supplémentaire de financement depuis la destination du contrat a ensuite réussi sur les deux profils dans la version compilée. Les 98 cas du dépôt ont ainsi été exercés. Les contrôles ciblés du build reprennent aussi six parcours de la campagne générale après les derniers ajustements visuels et de navigation.

Le 17 décembre 2026, 127 tests Vitest ont réussi. La simulation couvre l’ouverture de la route, les offres de fret, le marché, la relation avec Néris, le recrutement de Tilio, les six choix des rencontres locales et les aménagements du chantier. Les tests comparent les deux itinéraires et les trois météos, le cumul plafonné avec les alizés et le maintien du coût des voyages terrestres ou célestes. L’import rejette notamment un chantier utilisé avant une visite.

Sur le build Pages local, huit exécutions Playwright ont validé le premier départ, le passage de Reverse Mountain après travail, la reprise d’une destination après le paiement d’une caution et la progression depuis la création jusqu’au retour de Water Seven. Le test compare le coût du même retour, avant et après intervention. L’aller coûte 5 énergie grâce aux alizés, déjà consommés au retour. Le gréement réduit ce retour de 13 à 9 énergie et le débit à la traversée est conforme.

Les parties de reprise jouées avec Playwright par l’interface ont utilisé Chromium à 320 × 568, 390 × 844 et 1280 × 800. L’import 0.14.0 de Skypiea, le remplacement d’un aménagement, le fret, les trois rencontres, l’export du navire et l’import dans un profil vierge sont détaillés dans le [registre des playtests](playtests.md). La houle annonce quatre points de santé protégés et la santé reste à 100. Aucun débordement horizontal ni erreur JavaScript sur ces parcours. Safari sur iPhone physique reste à couvrir.

Les sous-agents chargés de la simulation, de l’interface et du parcours de Water Seven ont préparé le moteur, le chantier et le scénario de bout en bout. Les premières exécutions de ce scénario ont révélé un raccourci hors champ et une comparaison de coûts faussée par les alizés. Deux autres délégations ont couvert la revue de navigation avec le recrutement manquant, puis les rencontres des canaux. L’intégration centrale a corrigé les écarts et rejoué les parcours sur le build final. TypeScript, Vite, ESLint et Prettier ont réussi. Une deuxième compilation a produit les mêmes fichiers.

## Validation de la 0.14.15

Le 17 décembre 2026, 117 tests Vitest et les huit exécutions Playwright Paradis, Alabasta, Jaya et Skypiea ont réussi sur Chromium ordinateur et mobile. Les cas de Little Garden couvrent les nouvelles descriptions, le tirage reproductible, l’absence de répétition immédiate, les effets prévus et la reprise d’une ancienne rencontre. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur le build Pages joué au toucher à 320 × 568, une sauvegarde exportée à Drum en 0.11.0 a repris à Little Garden après une traversée. Le hissage des caisses a rapporté 14 pièces, au prix de 9 énergie et 3 santé. La réparation a rapporté 13 pièces et 3 compétence contre 7 énergie. Laisser passer la harde a rendu 5 énergie et ajouté 2 réputation. Les effets ont correspondu à l’aperçu. Le choix reste visible après la recharge. Une chaloupe renversée en attente dans une sauvegarde exportée en 0.14.14 a également été résolue. Aucun débordement horizontal ni erreur JavaScript. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.14

Le 17 décembre 2026, 114 tests Vitest et 18 exécutions Playwright ont réussi. Les cas de Drum couvrent le tirage reproductible des trois scènes, leur non-répétition immédiate, les choix et la reprise d’une ancienne rencontre en attente. Le parcours du Paradis atteint Drum depuis la création et vérifie aussi la position du dernier choix après rechargement. TypeScript, Vite, ESLint et Prettier ont également réussi.

La campagne générale sur le build de production a obtenu 85 réussites sur 94. Les neuf échecs proviennent de réponses HTTP vides du serveur de test à l’ouverture de la page. Les huit contrôles ciblés de la version suivante ont réussi avec le serveur Vite.

Sur le build Pages joué au toucher à 320 × 568, les trois scènes ont été atteintes depuis une sauvegarde 0.11.0. Pour les choix joués, le bouillon rend 7 santé, la tournée apporte 14 pièces avec une perte de santé et d’énergie, et le balisage rapporte 11 pièces et 5 points de compétence. L’ancienne fête exportée pendant une partie 0.14.13 est importée puis résolue sur la 0.14.14. Après rechargement du poêle sur le build corrigé, le dernier choix se termine à 435 px, au-dessus du dock à 457 px. Aucun débordement horizontal ni erreur JavaScript. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.13

Le 17 décembre 2026, 111 tests Vitest, les six exécutions Playwright Grand Line et 20 exécutions des parcours voisins ont réussi. Le nouveau parcours crée un Pirate, rejoue quatre défis, rencontre une première patrouille en mer puis en déclenche une autre à Reverse Mountain. Il vérifie le rechargement pendant celle-ci, le bilan focalisé, le retour au Log Pose, le repos et le départ vers Whisky Peak. Sur la 0.14.12, il atteint le même bilan et échoue au raccourci absent. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur le build Pages joué au toucher à 320 × 568, une sauvegarde 0.9.0 a reproduit la patrouille après deux cycles travail et repos à Loguetown. Une fois la décision prise, « Reprendre le Log Pose » est visible entre 370 et 414 px, au-dessus du dock à 505 px. Le lien focalise le Log Pose. Le repos puis la traversée réussissent, avec Whisky Peak rejoint à 05 h. Aucune erreur JavaScript. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.12

Le 16 décembre 2026, 111 tests Vitest et les quatre exécutions Playwright Grand Line ont réussi sur Chromium ordinateur et mobile. Le cas principal vérifie le focus à l’arrivée au Cap, le repos visible au-dessus du dock, les six heures jouées, le rechargement, le retour au Log Pose et le départ. Les deux contrôles du blocage par un fret actif réussissent aussi. TypeScript, Vite, ESLint et Prettier ont également réussi.

La suite générale des 92 exécutions Playwright a réussi sur Chromium ordinateur et mobile.

Sur le build Pages joué au toucher à 320 × 568, une sauvegarde 0.9.0 de Loguetown a franchi Reverse Mountain à 12 h et atteint le Cap à 20 h. Le repos apparaît entre 68 et 155 px, contre un début à 483 px sur la 0.14.11. Après les six heures et un rechargement, le retour focalise le Log Pose et le bouton de départ apparaît entre 330 et 374 px, au-dessus du dock à 457 px. Whisky Peak est rejoint à 07 h. Aucune erreur JavaScript. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.11

Le 16 décembre 2026, 111 tests Vitest et 20 exécutions Playwright ont réussi. Les parcours navigateur couvrent le Marché, les Contacts, le fret, la carrière Pirate, l’Atlas et les sauvegardes. TypeScript, Vite, ESLint et Prettier ont également réussi. Sur le build de production à 320 × 568, le Journal reprend les 60 entrées d’une sauvegarde exportée à Skypiea. La touche Fin atteint la dernière carte au-dessus du dock et Entrée sur le raccourci Journal replace le focus sur le titre. L’Atlas conserve le chapitre Escales ouvert après un détour par le Journal.

Deux comparaisons alternées utilisent 24 gestes par action et par version, après échauffement, sur Chromium iPhone SE émulé avec un ralentissement CPU de 4×. Les mesures partent du clic et s’arrêtent au premier callback de trame. Les mêmes actions et la même sauvegarde sont utilisées. Le temps médian de la Carte passe de 63,4 à 50,1 ms, celui du Journal de 40,8 à 31,6 ms et celui d’Escale de 59,5 à 50,8 ms. Les tâches d’au moins 50 ms recoupent 23 puis 20 ouvertures de la Carte, 12 puis 5 du Journal, et 20 puis 16 d’Escale. À vitesse CPU normale, les médianes de référence allaient de 12,6 à 13,5 ms. Aucun débordement horizontal ni erreur JavaScript dans les essais comparés. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.10

Le 16 décembre 2026, 111 tests Vitest, les deux nouvelles exécutions Playwright et les 34 exécutions des parcours voisins ont réussi. La régression échoue sur la 0.14.9 au raccourci absent. Sur la version corrigée, elle vérifie le JSON de la partie, le focus restitué, le défilement et la vente sans détour sur Chromium ordinateur et iPhone SE émulé à 320 × 568. Les parcours voisins couvrent la partie, l’import, le Marché, les Contacts, l’arrivée du fret et le carnet. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur le build Pages joué au toucher à 320 × 568, la partie exportée contient trois unités de sel. Le panneau s’ouvre et se ferme à 495 px de défilement. Les commandes de sauvegarde et d’export font 44 px de haut. Vendre reste entièrement visible entre 297 et 341 px, au-dessus du dock à 457 px, et la vente aboutit. À 390 × 844, la position reste à 424 px et la vente aboutit aussi. Aucun débordement horizontal ni erreur JavaScript. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.9

Le 16 décembre 2026, 111 tests Vitest et 12 exécutions Playwright Marché et Pavillon ont réussi sur Chromium ordinateur et mobile. La régression mobile échoue sur la 0.14.8 car le dock recouvre Acheter et Vendre. Le correctif conserve les totaux accessibles, le stock, la caisse et le bilan de vente au clavier. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur le build Pages joué au toucher à 320 × 568, les deux commandes de 44 px apparaissent à 297 px du haut, contre 498 px avant correction et un dock à 476 px. L’achat de trois sels coûte 21 pièces, la vente rapporte 15 pièces. La quantité saisie survit au détour par le Journal et la cale vendue est toujours vide après rechargement. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.8

111 tests Vitest et les quatre exécutions Playwright de la carrière pirate ont réussi sur Chromium ordinateur et mobile à 320 × 568. La compilation Vite et TypeScript, ESLint et les contrôles de format ont également réussi. Le scénario recrute Nilo, ouvre le Journal, revient au Pavillon puis aux expéditions. Il contrôle la disparition de l’offre de recrutement, la zone tactile au-dessus du dock, le focus et la reprise après rechargement. Le défi et le passage à Loguetown restent jouables.

Depuis une sauvegarde à Jaya, le build compilé a repris un équipage qui compte Iska. Sur iPhone SE émulé, le raccourci place « Chercher un trésor » entre 298 et 342 px du haut, au-dessus du dock à 476 px. Le bouton reste visible après rechargement. L’expédition va de 02 h à 06 h, rapporte 34 pièces et rejoint le Journal. Aucun débordement horizontal ni erreur JavaScript. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.7

La suite générale des 88 exécutions Playwright a réussi sur Chromium ordinateur et mobile avec un dossier de sorties dédié.

111 tests Vitest et 12 exécutions Playwright ciblées ont réussi. Deux exécutions supplémentaires sur le build de production ont joué la route céleste depuis la création jusqu’au retour à Jaya, sur Chromium ordinateur et iPhone SE émulé à 320 × 568. Après l’achat de sel et un repos, le raccourci de travail permet de quitter Jaya à 18 h, dès l’ouverture du courant. Le retour aux Routes célestes conserve le focus après rechargement. TypeScript, Vite, ESLint et Prettier ont également réussi.

Au toucher, une sauvegarde exportée à Jaya à 02 h avec 3 pièces a permis de rejouer le départ à 06 h et l’arrivée à Skypiea à 10 h. Le raccourci de 44 px commence à 195 px du haut. Une variante partant de la même sauvegarde dépense 40 points d’énergie à l’entraînement. Les deux manques s’affichent ensemble, le lien cible le repos (10 → 54 énergie) puis le travail devient l’action proposée. Aucun débordement horizontal ni erreur JavaScript sur ces deux parcours. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.6

111 tests Vitest et les quatre exécutions Playwright de la suite d’arrivée du fret ont réussi sur Chromium ordinateur et mobile à 320 × 568. Les deux scénarios reproduisaient la difficulté sur la 0.14.5. Après correction, ils vérifient la reprise pendant la rencontre ou après l’arrivée, le focus, la zone tactile au-dessus du dock et la livraison. TypeScript, Vite, ESLint et Prettier ont également réussi.

La suite générale a terminé 84 exécutions sur 88. Un lancement concurrent a réutilisé le dossier de résultats et laissé quatre traces manquantes à la fermeture du navigateur. Les quatre scénarios concernés ont réussi au rejeu avec un dossier dédié.

Sur le build Pages joué au toucher à 320 × 568, le lien de remise apparaît à 42 px du haut à Estive Bleue. Avant correction il était à −86 px après l’arrivée directe et à 964 px après la résolution de la rencontre. Les passages côtier, au large et par le détour de Moulins Gris ont tous abouti à une livraison. Aucun débordement horizontal ni erreur JavaScript sur ces trois parcours. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

## Validation de la 0.14.5

111 tests Vitest et 12 exécutions Playwright ciblées ont réussi sur Chromium ordinateur et mobile, dont les parcours Grand Line, Skypiea, Alabasta et Cartographe qui avaient atteint leur limite de temps lors de la suite 0.14.4 à quatre ouvriers (78 réussites sur 82). La variante avec rechargement après le repos a réussi sur mobile et lors du rejeu ordinateur isolé en 7,7 s, après un dépassement de 30 s pendant deux campagnes lancées en parallèle. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build de production à 320 × 568 a été rejoué en Rude et Survie. En houle, le passage côtier reste disponible alors que le large exige 30 points d’énergie. À 25 points, le raccourci cible le Repos. Après recharge à 69 points, il rouvre le passage d’Estive Bleue et focalise le résumé. La météo se retrouve à 63 px du haut de l’écran, contre 1 091 px avec le retour générique de la 0.14.4. Un sous-agent a rejoué les retours du large, de la côte et de la caravane, dont l’arrivée à Alubarna depuis une partie exportée à Nanohana. Les trois parcours ont conservé le focus en utilisant précédent, suivant et rechargement. [Registre des playtests](playtests.md)

## Validation de la 0.14.4

111 tests Vitest et les quatre exécutions Playwright de la suite Fret ont réussi sur Chromium ordinateur et mobile. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur le build de production à 320 × 568, le rappel du contrat est à plus de 350 px au-dessus de l’écran quand il reste 4 h. Le bouton Repos, qui coûte 9 h, affiche l’avertissement et reste entièrement visible. Le message est absent avec 13 h restantes et après expiration. Le test Playwright vérifie aussi le texte accessible, le rechargement et l’abandon du contrat. [Registre des playtests](playtests.md)

## Validation de la 0.14.3

111 tests Vitest et les quatre exécutions Playwright de la suite Fret ont réussi sur Chromium ordinateur et mobile. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur le build de production à 320 × 568, le premier fret d’un départ en rythme Rapide affiche son cap dans Escale, puis 13 h et 4 h restantes au fil des repos. Les 4 h restent affichées après rechargement. Après l’échéance, le rappel ouvre le contrat expiré. Le scénario automatisé confirme la perte de la caution et la disparition du rappel à l’abandon. [Registre des playtests](playtests.md)

## Validation de la 0.14.2

111 tests Vitest ont réussi. Sur 82 exécutions Playwright, 81 sont passées au premier passage. La suite a révélé que le menu quittait aussi l’écran sur ordinateur après un achat. Après extension du correctif au bureau, les deux exécutions ciblées Marché → Contrats ont réussi. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build de production a repris une sauvegarde 0.14.1 créée à Skypiea en jouant jusqu’au rang Ami avec Luma. Sur Chromium iPhone SE émulé à 320 × 568 et 390 × 844, le menu Port reste accessible après les soins et pendant le passage de Marché vers Contrats. À 320 px, le vrai bouton de soin apparaît entre 393 et 437 px, au-dessus du dock. Les soins font passer la santé de 88 à 100. La recharge d’une partie ouverte sur une rencontre conserve celle-ci sous Explorer et le bilan au même endroit. [Registre des playtests](playtests.md)

Le téléchargement des binaires WebKit de Playwright a été refusé par le réseau de l’environnement. Safari sur iPhone physique reste à vérifier.

## Validation de la 0.14.1

111 tests Vitest ont réussi. Ils vérifient notamment les deux ensembles de nouvelles rencontres, le caractère déterministe des tirages, l’absence de répétition immédiate, les récompenses quand le moral et la réputation sont au maximum et l’import d’une ancienne rencontre. La suite complète de 80 exécutions Playwright a réussi sur Chromium ordinateur et mobile. Les 18 exécutions ciblant le parcours et le fret ont également été rejouées. TypeScript, Vite, ESLint et Prettier ont également réussi.

Sur Chromium, avec un iPhone SE émulé à 320 × 568 et sur un écran ordinateur, les versions de production 0.14.0 et 0.14.1 ont été rejouées depuis l’interface. La rencontre et le bilan restent près de l’activité, la Carte mène à l’action de récupération et le fret peut être remis depuis l’escale d’arrivée. Les sauvegardes 0.14.0 et 0.12.0 ont repris à Skypiea et Nanohana. Une rencontre locale a survécu au rechargement à Skypiea et à Alubarna. [Registre des playtests](playtests.md)

Avec un ralentissement CPU Chromium de 4×, un essai en alternance sur le même Journal de 60 entrées mesure la prochaine trame après ouverture à 67,15 ms de médiane avant correction, puis 26,35 ms avec le rendu différé. Dix ouvertures par variante. Le lecteur peut toujours focaliser la liste au clavier et rejoindre la dernière entrée avec Fin. Ces mesures concernent un navigateur émulé. Safari sur iPhone physique reste à vérifier.

Les sous-agents ont joué la reprise en Survie, écrit et vérifié les scènes locales et mesuré l’ouverture du Journal. La conversation principale a corrigé le placement des rencontres, intégré les raccourcis et rejoué les builds de production.

## Validation de la 0.14.0

Le 10 décembre 2026, 105 tests Vitest ont réussi. Les tests du passage céleste couvrent l’attente, les fenêtres de départ, les coûts, le blocage par un fret actif, le relevé à Skypiea et le retour. La suite complète a réussi ses 78 exécutions Playwright. Six vérifications ciblées ont ensuite rejoué la navigation, la fin d’un duel et le retour à une rencontre depuis la carte sur Chromium ordinateur et mobile. Elles incluent deux cas ajoutés pour le retour à une rencontre. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build de production servi localement a repris une sauvegarde 0.13.0 sur Chromium avec un profil iPhone SE émulé à 320 × 568. Le Pirate a préparé la traversée, attendu le courant et vérifié le blocage par un contrat actif. Il a rejoint Skypiea, recruté Éole, conservé son relevé après rechargement, redescendu à Jaya et réimporté sa sauvegarde dans un profil vierge.

Les parcours compilés à 390 × 844 et 1440 × 950 ont vérifié les cinq vues, les commandes d’au moins 44 px, le focus, le retour navigateur et la sous-vue retrouvée après rechargement. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

`skypiea_engine` et `sky_sim_tests` ont travaillé sur les règles et leurs tests. `skypiea_ui` et `skypiea_qa` ont livré l’interface du passage et ses scénarios. `voyage_layout`, `creation_ux` et `voyage_map` ont refondu le carnet, la création et la carte. `voyage_qa_routes`, `voyage_qa_core` et `voyage_qa_portcrew` ont adapté les parcours existants, vérifié la navigation et reproduit la perte du bilan de duel après changement de vue.

## Validation de la 0.13.0

Le 9 décembre 2026, 99 tests Vitest et 76 exécutions Playwright ont réussi. Les nouveaux cas couvrent la liaison maritime Nanohana–Jaya, le fret depuis Jaya, le coût des actions, les deux ordres d’enquête et la validation des sauvegardes. Les parcours Chromium sur ordinateur et mobile vérifient aussi l’avertissement de caution, le focus et la reprise entre les étapes. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build GitHub Pages servi localement a repris une sauvegarde 0.12.0 dans Chromium au profil iPhone SE (320 × 568). Le Pirate a rejoint Jaya, résolu une rencontre de traversée, recruté Iska et complété le dossier du Knock-Up Stream. Après plusieurs rechargements, il a livré son sixième fret à Nanohana et exporté sa partie. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

`jaya_engine` a livré le moteur et ses tests. `jaya_ui` a créé le panneau. `jaya_qa` a joué les deux ordres d’enquête en Chromium. `jaya_baseline` a exporté et réimporté la partie 0.12.0. `jaya_review` a relu les sauvegardes et les liaisons. La conversation principale a assemblé la carte, isolé le problème de caution et vérifié le build de production.

## Validation de la 0.12.0

Le 9 décembre 2026, 93 tests Vitest et 74 exécutions Playwright ont réussi. Les nouveaux cas couvrent les deux préparatifs de caravane, les seuils de chaleur, les blocages, les transitions, la compatibilité des sauvegardes et la conservation du Souffle des alizés et de l’état du générateur aléatoire. Playwright couvre le ravitaillement des oasis et la livraison terrestre sur Chromium ordinateur et mobile. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build GitHub Pages servi localement a repris une sauvegarde 0.11.0 dans Chromium au profil iPhone SE (320 × 568). Le Pirate a conservé sa prime et ses quatre livraisons. Il a préparé les relais, livré un cinquième fret à Alubarna, puis est revenu à Nanohana. Les durées, les frais du marché et les effets avant et après chaque départ ont été comparés. Un achat qui décale le départ d’une heure applique la température de la nouvelle heure. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

Les sous-agents natifs ont livré les règles et leurs tests unitaires, le panneau des routes, l’intégration économique, le scénario Playwright et une sauvegarde de référence exportée depuis la 0.11.0. La conversation principale a assemblé la carte, le parcours en caravane et la vérification du build de production.

## Validation de la 0.11.0

Le 9 décembre 2026, 87 tests Vitest et 72 exécutions Playwright ont réussi. Les nouveaux cas couvrent le relevé de Little Garden, le réglage du Log Pose, les effets de la mission, les liaisons contiguës, la reprise des sauvegardes et le froid de Drum. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build GitHub Pages servi localement a repris une sauvegarde 0.10.0 dans Chromium au profil iPhone SE (320 × 568). La quatrième livraison a été remise à Little Garden. Le réglage du Log Pose et l’Eternal Pose de Drum ont survécu aux rechargements. À Drum, le coût d’exploration a augmenté de quatre points d’énergie et le retour direct à Little Garden est resté disponible. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

`paradise_engine` et `paradise_engine/paradise_unit` ont travaillé sur la progression et les tests moteur. `paradise_ui` a livré le panneau et vérifié le parcours mobile. `paradise_qa` a exercé le parcours navigateur, et `paradise_baseline` a joué les trois livraisons et produit la sauvegarde utilisée pour le test de reprise. La conversation principale a adapté l’affichage des liaisons, ajouté l’effet du froid et vérifié le build de production.

## Validation de la 0.10.0

Le 9 décembre 2026, 79 tests Vitest et 70 exécutions Playwright ont réussi. TypeScript, Vite, ESLint et Prettier ont également réussi. Les nouveaux tests couvrent le relevé de Loguetown, le passage à sens unique, le fret actif, les prévisions de traversée, le réglage du Log Pose, la reprise des sauvegardes et les offres limitées aux routes ouvertes. Les scénarios Playwright ont exercé le parcours civil jusqu’à Whisky Peak et le blocage de la route quand un Pirate transporte encore un fret d’East Blue.

Le build GitHub Pages servi localement dans Chromium au profil iPhone SE (320 × 568) a repris un équipage Pirate 0.9.0 avec une prime d’un million. Le passage s’est terminé au Cap des Jumeaux. Le calibrage a survécu au rechargement, puis un nouveau fret a été livré à Whisky Peak. Le retour balisé au Cap était disponible. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

`grand_line_engine` et `grand_line_engine/grand_line_unit` ont travaillé sur la transition et ses tests. `grand_line_ui` a livré le panneau et son contrôle tactile, `grand_line_trade` a intégré le fret et les marchés, `grand_line_qa` a exercé les parcours Playwright et `grand_line_baseline` a exporté la partie Pirate 0.9.0. La conversation principale a assemblé les modules et vérifié la migration sur le build de production.

## Validation de la 0.9.0

Le 9 décembre 2026, 71 tests Vitest et 66 exécutions Playwright ont réussi. Les nouveaux cas couvrent la fondation, le recrutement, les deux expéditions, la prime, le quota, la Marine, la génération de Loguetown et la validation des noms et des sauvegardes. Playwright a exercé la carrière Pirate, une patrouille sauvegardée et l’accès à l’atlas avec un Cartographe.

Le build GitHub Pages a été joué localement dans Chromium au profil iPhone SE (320 × 568). Une sauvegarde de Pirate 0.8.0 a gardé sa carte, son don et son fret. La partie a recruté au Relais du Souffle, obtenu un trésor et terminé la livraison. Avec la graine Pavillon-5, une nouvelle partie a atteint 250 000 berrys de prime, déclenché une patrouille à Loguetown, repris la rencontre après rechargement et terminé l’inspection. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

Les sous-agents `piracy_engine` et `piracy_engine/piracy_tests` ont travaillé sur les règles et leurs tests. `piracy_ui` a livré le panneau, `piracy_canon` l’atlas, `piracy_qa` les scénarios navigateur et `piracy_legacy` la partie exportée. L’intégration et les vérifications complètes ont été exécutées dans la conversation principale.

## Validation de la 0.8.0

Le 8 décembre 2026, 63 tests Vitest et 62 exécutions Playwright ont réussi. TypeScript, Vite, ESLint et Prettier ont également réussi. Les nouveaux tests couvrent le seuil de découverte, les effets plafonnés, le quota partagé, les sauvegardes et le bonus de traversée déterminé au départ. Les parcours navigateur vérifient le soin, le changement de don, un départ au large avec bonus, puis un départ côtier au coût normal.

Le build GitHub Pages servi localement a repris une sauvegarde 0.7.0 créée sur une partie Survie. Sur Chromium au profil iPhone SE (320 × 568), le rang Confirmé du Duelliste, ses deux découvertes et le quota de don ont été retrouvés après rechargement. La Mémoire des pierres a donné les gains annoncés, puis le Souffle a réduit de 8 le coût du départ côtier le jour suivant. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

Quatre sous-agents natifs ont contribué. `gifts_engine` a livré les règles et leurs tests, `gifts_ui` le panneau et le parcours tactile, `gifts_qa` les scénarios Playwright et `gifts_baseline` le comparatif de progression du Duelliste. L’agent principal a intégré le don de traversée et vérifié la migration sur le build de production.

## Validation de la 0.7.0

Le 8 décembre 2026, 54 tests Vitest et 58 exécutions Playwright ont réussi. Les nouveaux tests couvrent les scores et les trois issues, les prévisions d’énergie, la limite quotidienne, les duels qui traversent minuit, le retrait à énergie nulle et la reprise de sauvegardes. TypeScript, Vite, ESLint et Prettier ont également réussi.

Le build GitHub Pages servi localement a repris une sauvegarde 0.6.0 créée sur une partie Survie. Sur Chromium au profil iPhone SE (320 × 568), le score et l’intention du partenaire ont survécu à un rechargement à la deuxième manche. Le retrait est resté disponible avec 9 points d’énergie et le fret a été livré après le repos. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

Le moteur et la validation ont été démarrés par `duel_engine`. `duel_ui` a livré le panneau et `duel_qa` a écrit les scénarios de victoire et de retrait. `duel_unit_finish` a exécuté les tests moteur. `duel_baseline` a joué la 0.6.0 et exporté la sauvegarde utilisée dans la vérification d’intégration. L’agent principal a intégré le module, vérifié l’import et ajouté la régression de retrait à court d’énergie.

## Validation de la 0.6.0

Le 8 décembre 2026, 47 tests Vitest et 52 exécutions Playwright ont réussi. TypeScript, Vite, ESLint et Prettier ont également réussi. Les nouveaux tests couvrent la météo déterministe, les coûts des deux routes, le risque de rencontre, les blocages et le calcul du délai de remise. Les scénarios Playwright sur Chromium ordinateur et mobile exercent les rafales, les effets annoncés et un fret livré à temps grâce au passage au large.

Le build GitHub Pages servi localement a été joué sur Chromium au profil iPhone SE (320 × 568). Une sauvegarde de la 0.5.0 a gardé le fret en cours et la confiance de Mara. La traversée au large vers le Relais du Souffle a duré 3 h par vent portant et son résultat est resté visible après rechargement. Le trajet retour a emprunté la côte, puis le fret a été livré. Safari sur iPhone physique reste à vérifier. [Registre des playtests](playtests.md)

Quatre sous-agents natifs ont contribué. `navigation_engine` a livré le moteur et ses tests. `navigation_ui` a livré la carte et joué la traversée à 320 px. `navigation_qa` a écrit et exécuté les scénarios d’interface. `navigation_dogfood` a comparé soins et conseils en Survie sur la 0.5.0. L’agent principal a intégré et testé l’estimation de fret et rejoué la migration sur le build de production.

## Validation de la 0.5.0

Le 8 décembre 2026, 39 tests Vitest et 48 exécutions Playwright ont réussi. Les scénarios Playwright tournent sur Chromium ordinateur et Pixel 7 émulé. TypeScript, Vite, ESLint et Prettier ont également réussi.

Les nouveaux tests couvrent les effets et coûts des contacts, les limites quotidiennes après minuit, l’isolement de la confiance par île et la validation des sauvegardes. Le scénario navigateur exporte la partie, l’importe dans un contexte vierge et vérifie la confiance et le service consommé après le retour au port.

Le build GitHub Pages servi localement a été joué sur Chromium au profil iPhone SE (320 × 568). Une sauvegarde créée et exportée en 0.4.0 a conservé le rang de carrière. Le parcours de Mara a couvert les rangs Allié et Ami, les repas, le rechargement et une traversée aller-retour. Le téléchargement de WebKit a reçu un refus du réseau Cloud. Safari sur iPhone physique reste à couvrir. [Registre des playtests](playtests.md)

Quatre sous-agents natifs ont contribué à cette livraison. `relations_engine` a implémenté les règles et les tests unitaires. `relations_ui` a livré le panneau et contrôlé ses commandes à 320 px. `relations_qa` a écrit et joué le scénario Playwright. `survival_playtest` a comparé les spécialités du Marchand et du Cuisinier sur le build 0.4.0. L’agent principal a intégré le carnet, corrigé les raccourcis et vérifié la migration sur le build de production.

## Validation de la 0.1.0

Validation du 7 décembre 2026 dans l’environnement Cloud, avec Node.js 24 LTS et Chromium système.

| Contrôle                                 | Résultat                                                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                               | 11 tests Vitest réussis. Reproductibilité, calendrier, coûts, récupération, traversées, événements et validation des sauvegardes. |
| `npm run test:e2e`                       | 6 tests Playwright réussis. 3 scénarios chacun sur Chromium ordinateur et Pixel 7 émulé.                                          |
| `npm run build`                          | TypeScript et compilation Vite réussis.                                                                                           |
| `npm run lint` et `npm run format:check` | ESLint et Prettier réussis.                                                                                                       |
| Version compilée sur le port 3000        | Page et illustration reçues en HTTP 200, départ d’une partie vérifié dans Chromium sans erreur JavaScript.                        |

L’installation `npm ci` a été reproduite dans un dossier vide à partir du manifeste et du verrou. L’archive compilée a été extraite, servie par le serveur HTTP de Python, puis utilisée dans Chromium pour démarrer une partie et jouer une activité. Aucun appel réseau externe ni erreur JavaScript n’a été observé pendant ce parcours.

Les scénarios navigateur couvrent les trois modes de création, les tirages partiel et global, les verrous, les effets de configuration sur la partie, l’effet d’une activité sur le temps et l’énergie, le journal, la sauvegarde automatique, l’export et l’import, le refus d’un fichier invalide et la résolution d’un événement avant une traversée.

Les contrôles mobiles emploient l’émulation Chromium. Safari, Firefox et les appareils physiques restent à tester.

## Vérifications Codex

Cinq sous-agents natifs ont effectué des travaux réels. `verify` a contrôlé Git, les références officielles et le chargement de la configuration Codex. `design_docs` a défini le périmètre et les critères de livraison. `simulation` a implémenté le moteur et ses tests unitaires. `voyage` a livré le tableau de bord et vérifié la navigation. `qa` a implémenté et exécuté les scénarios Playwright.

Le client Codex installé a chargé les huit profils natifs et découvert `studio-mission` dans une session de vérification isolée. L’exécution d’un profil nommé dans une nouvelle tâche Cloud reste à vérifier.
