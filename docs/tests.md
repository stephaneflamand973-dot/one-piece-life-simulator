# Rapport de tests · 0.1.0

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
