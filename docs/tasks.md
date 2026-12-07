# Registre des tâches

Les missions ci-dessous sont celles de la première version. L’état vérifié d’une livraison est consigné avec les résultats de tests et l’historique des versions.

| ID        | Mission                                                         | Périmètre et fichiers                                             | Dépendances et validation                                                                                                                          |
| --------- | --------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| STUDIO-01 | Établir l’organisation Codex et les règles de contribution.     | `AGENTS.md`, `.codex/`, `.agents/skills/` et documentation Codex. | Consulter la documentation officielle. Vérifier une délégation native par exécution réelle. Distinguer les profils configurés des agents exécutés. |
| DESIGN-01 | Spécifier la première boucle et ses limites.                    | Cahier des charges, architecture, décisions et feuille de route.  | Vérifier la concordance avec les contrats du moteur et le périmètre livré.                                                                         |
| SIM-01    | Construire le moteur déterministe.                              | `src/sim/` et ses tests unitaires.                                | Vérifier la reproductibilité, les transitions, les coûts, le calendrier, les événements et la validation d’un état sauvegardé.                     |
| UI-01     | Intégrer la configuration du monde, la création et les tirages. | Application React et composants de saisie.                        | Vérifier les modes, l’édition de chaque champ, la stabilité des verrous et le passage au jeu.                                                      |
| UI-02     | Afficher et piloter le voyage.                                  | `src/Voyage.tsx` et ses styles.                                   | Utiliser l’état du moteur pour les lieux, les activités, le journal et les événements. Vérifier les deux tailles d’écran.                          |
| SAVE-01   | Permettre la reprise et le transfert de la partie.              | Adaptateur navigateur et intégration à l’application.             | Vérifier le rechargement, l’export JSON et l’import validé.                                                                                        |
| QA-01     | Exercer le parcours réel et restituer les résultats.            | Configuration Playwright, scénarios E2E et rapport.               | Lancer les contrôles de style, la compilation, les tests Vitest et les scénarios Chromium. Identifier les appareils et les limites.                |
| REL-01    | Préparer la livraison et la continuité entre sessions.          | Procédure de lancement, historique et Git.                        | Intégrer et relire le résultat. Préserver la branche principale. Vérifier le service local et l’accès à un aperçu privé, s’il est disponible.      |

## Format pour les nouvelles missions

Décrire l’objectif, le périmètre, les fichiers attribués, les contraintes, les dépendances, les livrables et les critères de validation. Consigner le résultat observé et le mode de vérification. La conversation principale intègre les contributions et tranche les modifications qui touchent des contrats communs.
