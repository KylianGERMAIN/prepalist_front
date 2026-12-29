# Changelog

Toutes les évolutions notables du front PrepaList sont documentées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/),
et le projet respecte le [Semantic Versioning](https://semver.org/lang/fr/).

## [Unreleased]

## [0.8.0] - 2026-12-29

**Requiert l'API 0.8.0, à déployer avant.**

### Ajouté

- **Mes recettes** : chacun crée, modifie et supprime ses propres recettes, visibles de son compte seul, et les retrouve avec le filtre « Mes recettes ». « Adapter chez moi » copie une recette du catalogue.
- **Proposer à tous** : une recette personnelle se propose depuis sa fiche et affiche son état (en attente, refusée avec le motif, publiée). L'admin la relit dans « À valider », la corrige, règle les ingrédients inconnus, puis l'accepte ou la refuse.

## [0.7.1] - 2026-12-29

### Corrigé

- **Page d'accueil** : le texte n'est plus coupé à droite sur les petits téléphones.

## [0.7.0] - 2026-12-29

**Requiert l'API 0.7.0, à déployer avant.**

### Ajouté

- **Page d'accueil** : un visiteur non connecté découvre PrepaList sur `/`, avec « Créer un compte » et « Se connecter ». Connecté, `/` reste le planning.
- **App installable** : icône sur l'écran d'accueil et ouverture en plein écran.
- **« Autre idée »** : sur chaque créneau, un bouton tire un autre repas, avec « Annuler ».
- **Choix d'un repas** : filtre par tag, et 50 repas proposés au lieu de 20.
- **Mode cuisine** : depuis un créneau ou une fiche, quantités calculées pour tes portions, étapes à cocher, écran qui reste allumé et note à la fin.

### Modifié

- **Planning** : le prochain repas s'affiche en grand avec ses actions (cuisiner, choisir, autre idée, portions, déplacer, retirer), et la semaine entière tient sous lui, sur téléphone aussi. Toucher un créneau le sélectionne. Une semaine passée garde « Ce midi » et « Ce soir » : seul « Vider » la redate.
- **Repas** : cartes à la place du tableau, recherche pendant la frappe et filtre par tag en un clic. Note, modification et suppression sont dans « ••• ».
- **Courses** : rayons en cartes, sur trois colonnes au bureau et deux articles par ligne sur téléphone. Cocher ne déplace plus rien, un rayon terminé se replie. Quantité, options et suppression sont dans « ••• », avec la mention « Ajouté à la main ». L'écran du téléphone reste allumé tant qu'il reste des articles.
- **Liste de courses** : un article vendu entier s'affiche à la quantité à acheter (« 1 rouleau », « 0,25 utilisé » dans ses options), partage compris.
- **Modales** : panneau ancré en bas sur téléphone, bouton principal toujours visible. Entrée valide directement, suppressions comprises.
- **Boutons et champs** : plus grands, au doigt comme à la souris pour les actions principales.

### Corrigé

- **Modales** : elles défilent au lieu de sortir de l'écran, et leur contenu ne les élargit plus (« Modifier le repas » était coupé sur téléphone).
- **Repas** : sur téléphone, note, tags et actions tiennent dans l'écran, sans défilement horizontal.
- **Petits écrans (320 px)** : l'en-tête et la liste de courses ne débordent plus.
- **Notifications** : elles ne couvrent plus la barre de navigation du bas.

### Retiré

- **Mode magasin** et sélection multiple des courses : la nouvelle liste les remplace.

## [0.6.1] - 2026-12-09

### Modifié

- **Liste de courses** : un article ajouté à la main part sur l'unité « pièce » au lieu d'aucune.

## [0.6.0] - 2026-10-05

### À lire avant de déployer

- **Requiert l'API v0.6.0, à déployer juste avant.** Sur l'API v0.5.0, la liste de courses plante et l'enregistrement d'un repas ou d'un créneau rend 400.
- **Nouvelles variables, toutes facultatives** : `NEXT_PUBLIC_SENTRY_DSN`, et au build `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`.

### Ajouté

- **Planning** :
  - déplacer un repas par glisser-déposer, ou par « Déplacer vers » ;
  - option « aussi le repas suivant », qui remplace le bouton de copie des restes ;
  - marquer un créneau « dehors » ;
  - sur mobile, un jour par écran avec une barre de jours ;
  - créer un repas à la volée depuis le créneau.
- **Liste de courses** :
  - groupée par rayon ;
  - sélection multiple, suppression groupée, vidage, quantité modifiable sur la ligne, articles achetés en bas ;
  - mode magasin : écran maintenu allumé, lignes cochées d'un seul tap ;
  - partage de la liste en texte ;
  - rafraîchissement automatique entre appareils du même compte.
- **Repas** :
  - description et fiche en lecture seule ;
  - note depuis la liste ;
  - tags choisis parmi les existants ;
  - repas sans ingrédient signalés.
- **Unités** choisies dans une liste fermée et accordées en nombre, unité de la ligne préremplie depuis l'ingrédient.

### Modifié

- **Plus de resynchronisation de la liste après « Générer »** : l'API réconcilie elle-même.
- **Retours des tests en local** : sélecteurs, planning, liste de courses et repas.
- **Valider l'affectation d'un créneau avec Entrée.**

### Supprimé

- **Favoris** et **suivi « cuisiné »**, de bout en bout.

### Interne

- **Observabilité** : Sentry et propagation de `x-request-id` vers l'API.
- **CI** : contrôle du contrat de l'API, smoke Playwright, contrôle du titre de PR, Dependabot.
- **Documentation d'architecture** : modèle de rendu, flux d'authentification, conventions, ADR.
- **`api-types` régénérés** pour la liste réconciliée, les descriptions, le créneau suivant et les champs retirés.

## [0.5.0] - 2026-09-15

### Modifié

- **Le favori et la note appartiennent au compte, plus à la recette** : ils quittent le formulaire de repas, où ils décrivaient le catalogue partagé. L'étoile de la table devient le contrôle et bascule le favori du compte connecté, pour tous les comptes et non les seuls administrateurs — c'est l'état de l'appelant, l'API ne le réserve pas. Elle bascule à l'écran sans attendre le serveur.
- **`api-types` régénérés** pour le contrat de plan moins profond et pour l'état par compte.

### Corrigé

- **Dernière page vide après avoir retiré un favori** : sous le filtre « Favoris », retirer le dernier favori d'une page réduisait le total sans corriger l'URL ; la table affichait « Aucun repas » alors qu'il en restait. Une page hors bornes renvoie maintenant sur la dernière page réelle.
- **Invitation à créer un repas montrée à un compte qui ne le peut pas** : la création reste réservée aux administrateurs, le message d'état vide ne la propose plus aux autres.

### Interne

- **Tests en jsdom** (vitest) : la table des repas et la vue liste de courses sont couvertes, dont la bascule optimiste et l'appel d'action.

## [0.4.0] - 2026-08-05

### Ajouté

- **Bouton « Vider » le planning**, derrière une confirmation qui énonce exactement ce qui est perdu : tous les créneaux et les items de liste déduits des plats, les items ajoutés à la main étant conservés. La confirmation réutilise le composant Dialog de l'app plutôt que le `confirm` natif, non stylable et bloquant pour le thread principal.
- **CI bloquante** : lint (zéro warning toléré), types, tests et build. Jusqu'ici seul le déploiement sur tag existait, les tests ne tournaient jamais avant la prod et les erreurs de types n'apparaissaient qu'au build post-tag. Ajout d'un script `typecheck`, `next build` ne vérifiant que le graphe de build, ce qui laissait les fichiers de test non vérifiés.

### Modifié

- **Un seul planning, plus de navigation entre semaines** : le front consomme `GET /plan` et `GET /plan/shopping-list` sans paramètre d'URL. L'état vide « aucune semaine à cette date » et le bouton de création disparaissent, le plan existe toujours. Les en-têtes de jour affichent le nom du jour déduit de la date d'ancrage et de l'index du jour, sans date, avec un suffixe de tour au-delà de sept jours (« Mar +1 »). La navigation ne transporte plus la semaine dans l'URL, ce qui retire les frontières Suspense qu'elle imposait au layout.
- **Réglage du jour de courses** : le libellé annonçait des bornes « du dîner de ce jour au déjeuner de la semaine suivante ». Les deux moitiés sont devenues fausses — les créneaux sont symétriques, et le réglage n'agit plus sur un planning existant, il ancre le suivant.

### Corrigé

- **Jour courant mis en évidence sur le mauvais jour entre minuit et 2h** : l'index du jour était calculé dans un composant client, donc le prérendu serveur utilisait le fuseau du déploiement et l'hydratation celui du navigateur. Il est désormais résolu côté serveur dans le fuseau de l'application. Depuis que les dates ont disparu de l'affichage, la mise en évidence est le seul repère temporel restant et un décalage d'un jour n'était plus détectable à l'œil.
- **Liste de courses vide après génération d'un planning** : l'API ne synchronise paresseusement qu'une liste entièrement vide, et un item manuel survivant la rendait non vide pour de bon. La synchronisation est maintenant enchaînée après la génération.
- **« Plan généré » annoncé alors que la liste restait obsolète** : le résultat de la synchronisation était ignoré. L'action revalide dans les deux cas et invite à synchroniser à la main quand cette étape a échoué.
- **Dialogue de confirmation fermable pendant l'action** : il se fermait par Échap, par clic sur le fond ou sur la croix alors que ses deux boutons étaient désactivés.

## [0.3.0] - 2026-07-03

### Ajouté

- **Liste de courses éditable** : cochage persistant (optimistic UI), ajout d'items manuels, édition et suppression de tout item, et un bouton « Synchroniser » qui complète la liste depuis les plats sans écraser les quantités modifiées ni les cochages.
- **Navigation entre semaines** : boutons ← / → pilotés par l'URL (`?week=`), partagés entre le planning et la liste de courses (même semaine des deux côtés), avec repère « semaine courante ».
- **Réglage du jour de courses** : page `/settings` pour choisir le jour qui borne la semaine ; le planning démarre sur ce jour.
- **Planning** : suppression rapide d'un repas, signaux visuels sur les repas et mise en page responsive par jour.
- **Version de l'app en pied de page**.

## [0.2.0] - 2026-07-02

### Modifié

- **Actions repas réservées aux admins** : les boutons créer / éditer / supprimer un repas sont masqués pour les utilisateurs non-administrateurs, en cohérence avec le RBAC de l'API.

## [0.1.0] - 2026-07-01

Refonte v2 du front PrepaList (Next.js App Router + shadcn/ui). Remplace la v1 (préservée sous le tag `legacy-v1`).

### Ajouté

- **Socle v2** : Next.js App Router, React Server Components, Tailwind v4, composants shadcn/ui (variante base-ui).
- **Authentification** : login / register / logout via cookies httpOnly, refresh transparent géré par le proxy, zone applicative protégée.
- **Repas** : liste paginée avec filtres (favori, tag, nom), création / édition avec lignes d'ingrédients (react-hook-form + `useFieldArray`), combobox ingrédient (recherche serveur + création à la volée), marquage « cuisiné », suppression.
- **Planificateur** : grille hebdomadaire 7 jours × midi/soir, assignation de repas et portions par créneau, génération automatique.
- **Liste de courses** : vue agrégée par semaine avec check-off.
- **Design** : design system Graphite.
- **Déploiement** : cible Vercel, déclenché sur tag de version (auto-deploy Git désactivé via `vercel.json`).

[0.3.0]: https://github.com/KylianGERMAIN/prepalist_front/releases/tag/v0.3.0
[0.2.0]: https://github.com/KylianGERMAIN/prepalist_front/releases/tag/v0.2.0
[0.1.0]: https://github.com/KylianGERMAIN/prepalist_front/releases/tag/v0.1.0
