# Catalogue de démonstration

Ce dossier remplit la boutique avec 21 articles d'exemple (sacs, chaussures, vêtements), pour qu'elle ne soit pas vide.

## Fonctionnement
- Au démarrage de l'API (en local comme sur Render), si ce dossier existe, les articles sont ajoutés **une seule fois**.
  Le réglage `demo_catalogue_seeded` de la table `settings` le note : un article supprimé ou désactivé ne revient pas.
- Les photos sont des liens Unsplash, rien n'est copié dans `uploads/`.
- Les articles se modifient ensuite normalement dans l'administration (menu « Articles »).

| Fichier | Rôle |
|---|---|
| `articles.js` | la liste des articles (nom, catégorie, prix, stock, photo) |
| `index.js` | l'ajout automatique au démarrage |
| `retirer.js` | masque les articles de démonstration sur le site |

## Quand vous n'en avez plus besoin
1. (Facultatif) masquer les articles déjà en base : `node demo-catalogue/retirer.js` depuis `backend/`,
   ou les désactiver un par un dans l'administration.
2. Supprimer ce dossier `backend/demo-catalogue/`, puis commit et push.

Rien d'autre à modifier : l'API vérifie simplement si ce dossier existe.

Pour rajouter le catalogue après coup (dossier toujours présent), supprimez la ligne `demo_catalogue_seeded`
de la table `settings`, puis redémarrez l'API.
