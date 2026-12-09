# Contrats du port

Les contrats ajoutent une boucle de transport rémunéré au carnet de voyage. Depuis le port actuel, comparez les offres de cargaison, choisissez une destination et prévoyez votre traversée avant d’engager des pièces.

## Transporter une cargaison

1. Dans **Contrats du port**, examinez la destination, le délai, la caution et la récompense. Vous pouvez prendre une cargaison à la fois.
2. Acceptez une offre si vous disposez de la caution. La somme est retirée immédiatement de votre bourse. L’acceptation prend une heure de jeu. L’offre vous indique le montant manquant si le solde restant ne couvre pas le trajet direct.
3. Sur la carte, consultez l’itinéraire jusqu’à la destination. L’estimation inclut le trajet et l’heure de remise. En mer, gardez une marge pour résoudre une rencontre. Entre Nanohana et Alubarna, vérifiez l’énergie demandée par la caravane à l’heure de départ.
4. Livrez au port de destination. La livraison prend une heure et doit se terminer à l’échéance ou avant. La caution est alors rendue, la récompense est versée en plus et votre réputation augmente.

Quand le délai ne permet plus de finir la livraison, le paiement devient indisponible. Un contrat expiré occupe toujours la place. L’abandon la libère, prend une heure et fait perdre la caution. L’échéance se mesure en jours et heures de jeu. Le contrat, la caution et l’échéance sont conservés dans la sauvegarde.

## Fonctionnement

Le port renouvelle périodiquement ses offres selon le calendrier du jeu. À paramètres du monde, port et période d’offres identiques, les offres sont reproductibles. Le moteur TypeScript calcule les offres et contrôle les transitions d’acceptation, de livraison et d’abandon. L’interface lit les règles du moteur pour afficher les choix, les délais et les blocages. Une fois la cargaison livrée, le contrat actif est clos et son paiement ne peut être répété.

La sauvegarde inclut le carnet de contrats (`contractBook`) lorsqu’il existe. Une ancienne partie dépourvue de cette donnée reste chargeable et commence sans contrat actif ni livraison enregistrée.

## Parcours exploratoire

- Depuis une partie neuve, comparez les offres et relevez le solde. Acceptez un contrat, vérifiez l’écart de solde, rechargez la page et rejoignez sa destination via la carte.
- À destination, vérifiez qu’il reste assez de temps, livrez, puis comparez le nouveau solde à la caution et à la récompense affichées. Rechargez et vérifiez que la livraison est enregistrée et que le versement ne se répète pas.
- Dans une autre partie, laissez filer le délai, puis abandonnez. Vérifiez le message d’échéance, le solde et la possibilité de reprendre un contrat.
- Rejouez avec les mêmes paramètres et au même port à la même période pour comparer les offres. Importez une sauvegarde issue d’une version antérieure pour vérifier l’accès au panneau et poursuivre la partie.
