# État du projet

## Reconstruction Hackathon Demo V2 — Phase R01 (8 décembre 2026)

Travail local sur `codex/design-v2-rebuild`, à partir du checkpoint `87ebba9` conservé sur `codex/hackathon-demo`. Le shell partagé, les huit destinations, les routes de premier niveau, les URL d'onglets Copy/Competitions, les profils validés, la 404, les tokens centraux, la bibliothèque UI et le showcase interne sont implémentés. Le showcase répond 404 dans le build de production local. Les règles métier, le client Phoenix et les simulations existantes sont conservés. [Dossier de revue R01](docs/rebuild/R01_ARCHITECTURE_DESIGN_SYSTEM/IMPLEMENTATION_REPORT.md) et [captures](docs/rebuild/R01_ARCHITECTURE_DESIGN_SYSTEM/SCREENSHOT_INDEX.md).

Vérifications : format, lint, typecheck final, 16 tests et build réussis ; contrôles HTTP de production locale 200/404 conformes. Les captures navigateur couvrent les cinq viewports CSS, avec dimensions raster effectives parfois réduites par le moteur de capture. **R01 est soumise à revue, non validée** : le contrôleur de compatibilité contient encore le markup et l'état des pages historiques ; leur extraction indépendante reste ouverte. Aucune reconstruction R02, Phase 1.5, transaction ou déploiement public.

## Audit documentaire — 8 décembre 2026

À la demande de l'utilisateur, l'implémentation locale a été auditée sans correction du produit ni déploiement. Le dossier [MYQUANT_IMPLEMENTATION_REVIEW](docs/audit/MYQUANT_IMPLEMENTATION_REVIEW/README.md) contient 88 lignes de conformité, les dossiers par interface, 109 captures PNG issues du navigateur (avec JPEG source), les 39 références de design copiées à l'identique et un index de dimensions réelles. [Archive ZIP](MYQUANT_IMPLEMENTATION_REVIEW.zip) créée. Les écarts majeurs concernent la profondeur des profils, compétitions, Copy Trading, cartes/collection et l'absence de Marketplace. Les captures n'ont pas les dimensions raster exactes demandées à cause du service de capture ; cette limite est indiquée dans le dossier. Aucun fichier applicatif n'a été modifié dans le cadre de l'audit.

Date : 7 décembre 2026. **Phases 1.1–1.4 réalisées dans leur périmètre autorisé.** Phase 1.5 non autorisée.

## Hackathon Demo

### Refonte Design V2 — 7 décembre 2026

La direction artistique et les spécifications du [handoff V2](docs/MYQUANT_DESIGN_V2/README.md) sont intégrées comme références internes. Le dossier source, trouvé dans l'archive `Myquant`, a été copié de façon ciblée sans code ni asset runtime legacy ; voir [registre](docs/legacy/REGISTER.md). Un checkpoint de la première démo est conservé dans `git stash` (`checkpoint before design v2`). Branche : `codex/hackathon-demo`.

Implémenté localement : palette et shell mats V2 ; landing indépendante, dashboard et routes `/app/...` rechargeables ; screener 25 personas fictifs avec recherche/tri/filtre marché, profil à onglets honnêtes sur les métriques indisponibles, suivi persistant ; cartes à six couleurs et multiplicateurs validés, avec 25 portraits originaux générés pour cette démo et utilisés aussi dans les listes ; pack avec cinq versos neutres à révéler, collection persistante avec recherche/rareté, lineup Fantasy et score calculé sur scénario synthétique ; Competition Hub à cinq onglets avec W1 interactive et W2–W6 sans résultats futurs inventés ; Copy Trading unifié à cinq onglets, simulation locale d'allocation, ajout/retrait, pause/reprise/arrêt, activité persistante, sans trades ni PnL fictif ; Phoenix mark et inspection read-only maintenus. Toutes les métriques Phoenix observées restent séparées des personas et du scénario.

Coupes explicites avant deadline : analytics historiques cohérents sur six semaines, classement Quant réel, marketplace transactionnelle simulée, wallet, positions Copy et Quant Fund. La lineup utilise désormais une modal avec brouillon, annulation et sauvegarde explicite. Le dossier V2 décrit d'autres cibles, mais les données historiques Phoenix et les droits ne permettent pas de les présenter comme réelles. Bitquery documente des cubes d'événements Phoenix, mais accès/coût/droits non validés ; Perps Observatory requiert des connexions PostgreSQL non fournies. Aucune source complémentaire n'est branchée. Les maquettes ne sont pas servies comme assets.

Vérifications V2 après intégration des portraits : `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (13 tests), `npm run build` et `git diff --check` réussis ; routes dynamiques `/app/[[...slug]]` incluses. Navigateur : landing, dashboard et découverte revus après intégration ; hub/lineup en modal (brouillon annulé puis capitaine sauvegardé, score modifié et conservé après reload), ouverture et reveal de pack, collection, profil, simulation Copy avec persistance après reload ; largeur 390 px sans débordement horizontal. Captures dans `docs/demo/screenshots-v2/`, dont `landing-v2.jpg`, `discover-portraits.jpg`, `lineup-modal.jpg` et `lineup-mobile.jpg`. [Script vidéo](docs/demo/VIDEO_SCRIPT.md) préparé en anglais ; enregistrement et soumission restent à faire. Aucun déploiement public. Le build est techniquement prêt pour une revue Vercel ; l'expérience ne satisfait pas encore toutes les spécifications cibles V2. Phase 1.5 suspendue.

Vercel : un projet `myquant` existe dans le compte connecté mais correspond potentiellement au legacy ; aucun projet V2 n'est lié à ce dépôt. À la publication autorisée, créer/sélectionner un projet distinct avec racine `apps/web`, npm workspaces détectés depuis le dépôt, et l'option d'inclure les sources hors racine pour `packages/phoenix` si nécessaire. Vérifier la build distante, l'accès anonyme, les routes profondes et les erreurs API avant de communiquer l'URL. Aucune variable secrète n'est requise pour le parcours demo actuel ; ne pas réutiliser les variables du projet legacy. [Documentation Vercel monorepos](https://vercel.com/docs/monorepos).

Démo locale implémentée sur `codex/hackathon-demo`, distincte de la roadmap S1. Parcours fonctionnel en anglais : landing, découverte de 25 personas fictifs et profils, pack Genesis de cinq cartes, six raretés, collection persistante dans le navigateur, lineup de cinq Quants distincts avec capitaine, score calculé selon les règles V2, classement simulé, et Copy Trading clairement marqué `Concept Preview` sans transaction. Panneau Phoenix read-only : mark SOL et inspection ponctuelle d'une autorité publique saisie par l'utilisateur, sans stockage des réponses. Les données réelles, synthétiques et conceptuelles sont séparées visuellement.

Vérifications du 7 décembre : `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (11 tests), `npm run build` réussis. Parcours contrôlé dans le navigateur : ouverture de pack, persistance après rafraîchissement, lineup/capitaine/score, profil et Copy Preview, réponses Phoenix réelles, rendu mobile 390 px et desktop 1280 px sans débordement horizontal. Captures dans `docs/demo/screenshots/`. La gestion HTTP 429 est couverte par les tests du client Phoenix ; la disponibilité de l'API en démonstration demeure externe.

Restent facultatifs avant soumission : wallet sans transaction, comparaison de Quants, présentation Quant Fund et animations supplémentaires. Aucun de ces éléments ne bloque le parcours actuel. Les visuels legacy ont été inspectés en lecture seule ; aucun n'a été importé faute de droits établis. **Aucun déploiement public, vidéo ni soumission n'a été effectué** : l'autorisation s'arrête avant le déploiement. ROI historique toujours `Under review`, droits de données ouverts, Phase 1.5 non commencée.

## Hackathon public release — 8 December 2026

Authorized release on the isolated `codex/design-v2-rebuild` branch. The separate Vercel project `myquant-v2-hackathon` and public source repository `Justtrying1001/myquant-v2-hackathon` are live; the existing legacy Vercel project was not changed. The public demo supports Discover, packs and collection, a saved Fantasy lineup, a read-only Phoenix market mark, and a Copy Trading Concept Preview. Release refinements add a financial Discover table, synthetic Quant profile metrics, a compact dashboard and landing navigation. Synthetic performance and fictional personas are labeled; historical Phoenix ROI remains under review. No funds, wallet transactions or real Copy Trading are implemented. The video and final hackathon submission remain for the team. Phase 1.5 remains suspended.

Local release checks: lint, typecheck, 17 tests and build passed; final format check and public verification are recorded at release completion. Submission materials are in `docs/submission/`.

## Phase 1.3–1.4

Package `@myquant/phoenix` read-only avec validation runtime, pagination, erreurs et tests synthétiques ; découverte courante des sous-comptes par autorité et dérivation PDA Rise. [Huit livrables et rapport](docs/research/phase-1/PHASE_1_3_1_4_COMPLETION_REPORT.md). Trois autorités sondées ; limites de couverture, HTTP 429 et droits de données ouverts. ROI toujours **Under review**. Aucun moteur de production, base, worker continu ou déploiement.

## Phase 1.1–1.2

Neuf livrables dans [docs/research/phase-1](docs/research/phase-1/PHASE_1_1_1_2_COMPLETION_REPORT.md). La documentation Phoenix actuelle et trois autorités publiques ont été sondées. API de valeurs, PnL, flux, fills, liquidations et état accessible de façon ponctuelle ; écarts entre OpenAPI et réponses effectives. Historique complet, droits de republication, ROI réconcilié et éligibilité restent ouverts. Aucun résultat commercial final.

Vérifications : format check, lint, typecheck, 1 test et build réussis le 7 décembre 2026 ; détails et limites dans le rapport de clôture.

## Réalisé

- Nouveau dossier et Git local indépendants ; aucune copie du code/secret/config de déploiement legacy.
- Documents V2, huit livrables Greenfield, audit précédent et recherche Phoenix historique classés par statut.
- Monorepo npm minimal, web Next.js et emplacement documentaire du worker ; aucune fonctionnalité métier.

## Vérifications

Voir `PHASE_0_COMPLETION_REPORT.md` pour les versions et résultats effectifs. Les validations de données Phoenix, la licence, l'attribution/consentement, le financement sous sold-out, la sécurité Solana et la réglementation restent ouvertes.

## Reprise de session

Lire `AGENTS.md` et `ROADMAP.md`. Ne pas commencer Phase 1.5 sans instruction explicite. L'ancien projet `C:/Users/etard/Documents/Myquant` sert uniquement de référence en lecture seule. La source produit est `docs/product/vision-v2/`.
