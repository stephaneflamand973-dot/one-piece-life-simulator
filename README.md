# ONE PIECE — LIFE SIMULATOR

Sandbox RPG maritime en français pour navigateur. Créez un personnage et tracez votre route dans East Blue puis Grand Line, deux régions de One Piece. Port-Écume, les équipages et les expéditions du jeu prolongent cet univers avec des lieux et des histoires originaux.

## Jouer

[Jouer dans le navigateur, sur téléphone ou ordinateur](https://stephaneflamand973-dot.github.io/one-piece-life-simulator/)

Ouvrez **Escale** pour retrouver la prochaine étape de votre voyage. Le raccourci conduit à la mission ou à la destination. Il reste possible de partir dans une autre direction depuis **Carte**.

## Découvrir les pouvoirs

Ouvrez **Équipage → Pouvoirs** dès le **Cap des Jumeaux**. Apprenez le Haki de l’observation pour économiser de l’énergie sur la feinte. Un autre jour de jeu, apprenez l’armement pour améliorer la garde. Le lien **Pratiquer en duel** permet d’essayer les deux techniques. Vous pouvez apprendre le Haki sans manger de fruit.

À **Water Seven**, ouvrez **Escale → Découvrir les Fruits du Démon**. Comparez les trois offres et confirmez seulement si le pouvoir vous convient. Ce choix est définitif pour le personnage. Vous perdez la faculté de nager. Pour secourir une chaloupe, il faudra désormais lancer une ligne depuis le navire, pour un surcoût de huit points d’énergie.

| Fruit             | Effet quotidien                                    | Action à Water Seven                                          |
| ----------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| Nœuds · Paramecia | +4 en compétence en explorant                      | Nouer les amarres à distance pendant l’alerte à l’Aqua Laguna |
| Marmotte · Zoan   | Jusqu’à 4 points de santé supplémentaires au repos | Passer sous les ponts à dos de Yagara                         |
| Brume · Logia     | 4 points d’énergie économisés au travail           | Inspecter le fourgon du train des mers pour corriger le tri   |

## Lancer le jeu en local

Avec Node.js 24 LTS et npm, depuis la racine du dépôt :

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 3000 --strictPort
```

Ouvrez `http://localhost:3000` sur la machine qui exécute la commande. Pour lancer la version de production depuis les sources, exécutez `npm run build` puis `npm run preview -- --port 3000 --strictPort`. Le dossier `dist/` peut être servi par tout serveur de fichiers HTTP statiques. Le jeu et ses polices fonctionnent à partir des fichiers livrés, sans API externe.

## Utiliser le carnet

Le carnet propose cinq vues. **Escale** regroupe les actions du quotidien. **Carte** montre les départs et les routes spéciales. **Port** rassemble les services locaux. **Équipage** suit votre progression et **Journal** conserve les événements.

Ouvrez **Port → Contrats** pour prendre une cargaison. Comparez les offres, réservez de quoi payer la traversée et livrez avant l’échéance pour toucher la récompense et récupérer la caution. [Fonctionnement des contrats](docs/contracts.md)

Dans la **Carte**, ouvrez **Passage au large** sous une île pour voir la météo et comparer les coûts. Le large fait gagner du temps et demande plus d’énergie. La houle et les rafales peuvent aussi entamer la santé. Pour un fret en cours, la carte indique si chaque route donne le temps de remettre la cargaison sans imprévu.

Quand les ressources bloquent un départ, la carte vous mène directement au travail ou au repos. Après votre arrivée avec un fret, **Remettre le fret** ouvre le contrat à livrer. Quand une activité déclenche une rencontre, le choix et le bilan apparaissent sous l’activité.

Ouvrez **Port → Marché** pour acheter et revendre des marchandises. Comparez les prix et les frais de traversée, puis choisissez la quantité à embarquer dans la cale. [Fonctionnement du marché](docs/markets.md)

Ouvrez **Équipage → Carrière**. Les actions liées à votre métier font avancer votre pratique. Le rang Confirmé débloque une spécialité dont le jeu affiche le temps, le coût et les effets avant exécution. [Guide des carrières](docs/careers.md)

Choisissez **Pirate** à la création, puis ouvrez **Équipage → Pavillon** pour nommer votre équipage et votre navire. Recrutez dans les ports et choisissez entre chercher un trésor et défier un équipage rival. Ces expéditions font monter votre prime de la Marine. Loguetown figure sur la carte des nouvelles parties Pirate, et l’**Atlas de One Piece** est accessible depuis la carte de toute partie. [Intégration de l’univers](docs/one-piece-universe.md)

Dans **Carte → Reverse Mountain**, relevez la route de Loguetown si elle manque. À Loguetown, terminez votre fret et préparez le passage à sens unique vers Grand Line. Le **Log Pose** se règle en six heures de jeu au Cap des Jumeaux, puis permet de rejoindre **Whisky Peak**.

À Whisky Peak, ouvrez **Carte → Routes du Paradis** et relevez le cap de **Little Garden**. Le réglage du Log Pose prend ensuite huit heures de jeu. Aidez les navigateurs de Little Garden pour obtenir un **Eternal Pose** vers **Drum**. Les contrats et les marchés tiennent compte des escales accessibles depuis votre position.

À Drum, ouvrez **Carte → Routes d’Alabasta** pour relever le cap de **Nanohana**. Au port, choisissez de ravitailler les oasis ou de préparer les relais. Le choix reste valable à l’aller et au retour. Vérifiez le coût, l’heure de départ et l’échéance de votre fret avant de prendre la caravane vers **Alubarna**.

Après votre première visite d’**Alubarna**, retournez à **Nanohana** et ouvrez **Carte → Routes de Jaya**. Relevez le cap, prenez la mer, puis observez les courants et croisez les témoignages à Jaya pour compléter le dossier sur le **Knock-Up Stream**. Les deux indices peuvent être recueillis dans l’ordre de votre choix.

Une fois le dossier complet, ouvrez **Carte → Routes célestes** à Jaya. Préparez la traversée et libérez tout fret en cours. Le **Knock-Up Stream** est accessible de **06 h à 11 h** et de **18 h à 23 h** incluses. Vous pouvez attendre le prochain créneau avec une action. À **Skypiea**, relevez la mer de nuages ou redescendez vers Jaya depuis le même panneau.

Après le relevé de Skypiea, redescendez à **Jaya** et ouvrez **Cap vers Water Seven**. Sur place, accédez au **Chantier de Water Seven** par l’escale ou la carte. Pour 18 pièces, renforcez la coque pour préserver jusqu’à 4 points de santé par gros temps au large, ou optimisez le gréement pour réduire de 4 le coût de base en énergie des traversées. Chaque intervention remplace l’aménagement précédent. Le prix, le temps et la fatigue sont affichés avant de choisir.

Ouvrez **Équipage → Duel** pour jouer trois manches d’entraînement. Observez l’intention du partenaire et comparez le point annoncé au coût en énergie de chaque choix. Vous pouvez vous retirer ou reprendre un duel sauvegardé. Un Duelliste gagne un point de pratique en jouant les trois manches.

Après votre première nouvelle escale, ouvrez **Équipage → Dons**. Choisissez le Souffle des alizés pour économiser de l’énergie à la prochaine traversée, la Source claire pour récupérer ou la Mémoire des pierres pour progresser en savoir-faire. Vous pouvez changer de don un autre jour de jeu. Les trois dons partagent un usage quotidien.

Ouvrez **Port → Contacts** pour rencontrer la personne qui peut vous aider au port. Donnez-lui un coup de main sur deux jours de jeu pour accéder à son service. Chaque île garde sa propre relation.

Utilisez **Sauvegardes** pour exporter votre partie en JSON ou la réimporter. La reprise automatique utilise le stockage du navigateur sur l’adresse du jeu. Avant de changer de navigateur, d’appareil ou de port, exportez la partie.

## Vérifier

```sh
npm run lint
npm run format:check
npm test
npm run build
npm run test:e2e
```

Les tests Playwright essaient Chromium à `/usr/bin/chromium` sur le Cloud. Pour un autre exécutable, définissez `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Si aucun exécutable système n’est retenu, installez le navigateur du projet avec `npx playwright install chromium`. Les profils de test couvrent un écran ordinateur et un Pixel 7 émulé.

Pour rejouer les parcours de playtest par l’interface, exécutez `npm run playtest`. Le registre décrit les observations exploratoires et le prochain parcours à jouer.

Le scénario `npm run test:e2e -- e2e/powers.spec.ts` rejoint Water Seven depuis la création. Pour un contrôle de reprise, la variable facultative `ONE_PIECE_POWER_PLAYTEST_SAVE` accepte le chemin d’un export du jeu à Water Seven, en mode Équilibré et à rythme normal, sans fruit, sans Haki et sans rencontre en cours.

## Continuité du studio

- [Instructions de contribution](AGENTS.md) et [studio Codex](docs/codex.md)
- [Cahier des charges](docs/specification.md) et [architecture](docs/architecture.md)
- [Registre des tâches](docs/tasks.md), [feuille de route](docs/roadmap.md) et [décisions](docs/decisions.md)
- [Rapport de tests](docs/tests.md) et [historique des versions](CHANGELOG.md)
- [Registre des playtests](docs/playtests.md) et [compétence de playtest](.agents/skills/playtest-loop/SKILL.md)
