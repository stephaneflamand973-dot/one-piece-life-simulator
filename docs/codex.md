# Studio Codex

Le studio travaille dans une conversation principale. GitHub conserve les changements et les décisions qui doivent rester accessibles après la session. Une nouvelle mission relit `AGENTS.md`, retrouve la branche et le contexte du dépôt, puis utilise `$studio-mission` quand un cadrage transversal ou une délégation est utile.

## Rôles natifs

| Rôle                                   | Identifiant                     | Périmètre                                                |
| -------------------------------------- | ------------------------------- | -------------------------------------------------------- |
| Game Designer                          | `game_designer`                 | Boucles de jeu, choix, critères d’acceptation            |
| One Piece Lore Specialist              | `one_piece_lore_specialist`     | Cohérence narrative, références, contenu original        |
| World Simulation Engineer              | `world_simulation_engineer`     | Moteur TypeScript, transitions, invariants               |
| Character & Career Designer            | `character_career_designer`     | Parcours, carrières, relations, progression              |
| Combat & Power Systems Designer        | `combat_power_systems_designer` | Règles, capacités, interactions et contreparties         |
| UX/UI & Art Director                   | `ux_ui_art_director`            | Parcours responsive, accessibilité et direction visuelle |
| Lead Developer                         | `lead_developer`                | Architecture, intégration et contrats                    |
| Quality Assurance & Balancing Engineer | `qa_balancing_engineer`         | Tests, régressions et équilibrage                        |

Les rôles sont définis dans `.codex/agents/` et le workflow dans `.agents/skills/studio-mission/SKILL.md`. Les fichiers du projet sont chargés par les clients Codex compatibles qui font confiance au dépôt. Dans les clients qui appliquent `agents.max_depth`, la profondeur est limitée aux sous-agents directs. L’agent principal conserve la délégation et l’intégration sur toutes les surfaces.

## Fiche de mission

- Objectif et comportement attendu
- Périmètre et fichiers attribués en lecture ou en écriture
- Contraintes de produit et d’environnement
- Dépendances et ordre des travaux
- Livrable attendu et contrôle à effectuer

En cas de travaux indépendants, donner à chaque spécialiste un périmètre d’écriture distinct. Réserver les décisions d’intégration, la validation combinée et la synthèse utilisateur à l’agent principal. Pour une revue indépendante, demander des constats et des étapes de reproduction en lecture seule.

## Vérification de l’activation

Dans une session neuve ouverte à la racine du dépôt, vérifier que les listes de compétences et de rôles contiennent `studio-mission` et les identifiants ci-dessus. Pour vérifier l’exécution, demander à l’agent principal de déléguer à `qa_balancing_engineer` une inspection Git en lecture seule, puis contrôler le résultat renvoyé par le sous-agent. Répéter ce contrôle dans la surface visée lorsque la configuration publiée est disponible. L’exécution d’un sous-agent générique dans une session existante valide le mécanisme de délégation de cette session. La découverte d’un rôle par un client local et son activation dans une future tâche Cloud se vérifient séparément.

[Configuration Codex](https://developers.openai.com/codex/config-basic) · [Sous-agents](https://developers.openai.com/codex/subagents) · [Compétences](https://developers.openai.com/codex/skills) · [Chargeur source des rôles](https://github.com/openai/codex/blob/main/codex-rs/agent-roles/src/loader.rs)
