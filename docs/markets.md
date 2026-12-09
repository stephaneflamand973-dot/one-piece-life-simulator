# Marchés des îles

Le carnet de voyage permet d’acheter et de revendre quatre marchandises aux escales. Chaque marché affiche ses prix d’achat et de vente. Les tarifs locaux sont déterministes et restent stables au fil du calendrier de jeu. L’achat et la revente de marchandises sont facultatifs.

## Acheter et revendre

1. Dans **Marché du port**, choisissez une marchandise et une quantité. Comparez les cours du port et l’**Achat total**. La cale marchande peut contenir jusqu’à 12 unités. L’achat exige assez de place et de pièces pour le lot.
2. Consultez **Revendre dans un autre port** avant d’acheter. Réservez les pièces nécessaires pour naviguer, puis rejoignez l’escale où vous souhaitez vendre.
3. Au marché d’arrivée, sélectionnez les unités transportées à céder et vérifiez la **Vente totale**. Chaque achat ou vente validé avance le calendrier d’une heure, quelle que soit la taille du lot.

Les provisions restent disponibles depuis les activités. Les [contrats du port](contracts.md) conservent leurs offres, leurs cautions et leurs délais.

## Lire la prévision

Pour un achat envisagé, la prévision multiplie l’écart entre le prix de vente à destination et le prix d’achat actuel par la quantité, puis déduit les frais d’une traversée directe. Lorsqu’on transporte déjà le lot, la comparaison indique le gain par rapport à une vente dans le port actuel. Elle n’utilise donc pas un nouvel achat pour décider si le départ est possible.

Le jeu indique le meilleur débouché et vérifie que la bourse et l’énergie permettent le trajet. Le prix d’un retour, d’un détour et les effets d’une rencontre restent à compter séparément.

À Alabasta, le marché utilise les frais de la caravane sur la liaison Nanohana–Alubarna. Si le lot reste à acheter, la prévision tient compte de l’heure de transaction avant d’évaluer la chaleur du départ.

Consulter les cours et modifier la quantité laissent la bourse, la cale et l’heure intactes. La prévision s’appuie sur les tarifs affichés. Pour établir le résultat réel, relevez les pièces payées et reçues ainsi que les conséquences éventuelles des rencontres.

## Continuer une partie

La cargaison achetée est conservée dans la sauvegarde et dans l’export JSON. Une sauvegarde antérieure dépourvue de cet inventaire commence avec une cale marchande vide et conserve sa progression.

## Parcours exploratoire

- Comparer les tarifs et les routes dans une nouvelle partie. Consulter plusieurs prévisions, puis vérifier que le solde, l’heure et la cale sont restés identiques.
- Acheter une marchandise, recharger, naviguer puis vendre. Relever le prix payé, les frais de traversée, les éventuels effets de rencontre et le montant reçu pour comparer la marge observée à la prévision.
- Remplir la cale et vérifier le retour de l’interface à la limite. Revendre une unité, puis confirmer qu’un achat redevient possible lorsque le solde suffit.
- Importer une sauvegarde antérieure, observer la cale vide et vérifier que les provisions et les contrats restent accessibles.
