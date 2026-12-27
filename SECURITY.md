# Sécurité

## Signaler une faille

Utilise le [signalement privé GitHub](https://github.com/axo47/Hyperlearn/security/advisories/new), pas une issue publique.

## Ce qui est vérifié

| Vérification | Outil | Bloque si |
| --- | --- | --- |
| Secrets, dans tout l'historique | Gitleaks | un secret est trouvé |
| Failles dans le code | Semgrep | gravité `ERROR` |
| Dépendances et configuration | Trivy | faille `HIGH` ou `CRITICAL` corrigeable |
| Workflows GitHub | zizmor, actionlint | gravité moyenne ou plus (zizmor), toute erreur (actionlint) |
| Inventaire des composants | Trivy (SBOM CycloneDX) | inventaire vide |

Les vérifications tournent à chaque push, à chaque pull request et chaque lundi. Une release n'est publiée que si tout est vert.

## Règles du projet

- **Aucun identifiant d'abonnement dans GitHub.** La CI utilise un faux modèle. Les vraies évaluations se lancent en local.
- **Hyperlearn ne touche jamais aux jetons.** Chaque CLI officielle gère sa connexion.
- **Les textes de benchmark ne sont pas fiables.** Ils sont envoyés à des agents capables d'agir : chaque appel tourne donc dans un dossier vide, outils coupés ou en lecture seule.
- **Tout est figé** : actions par SHA, images par digest, paquets par lockfile, benchmarks par révision. Les versions de Gitleaks, Semgrep et Trivy sont à mettre à jour à la main dans `security.yml`, car Dependabot ne les suit pas.

## À ajouter avec l'application

Quand il y aura un serveur web : en-têtes HTTP (CSP), protection CSRF, limitation de débit, contrôle des fichiers envoyés et test dynamique (OWASP ZAP). Le code d'animation écrit par l'IA devra tourner dans un bac à sable sans réseau, car c'est du code non fiable. Voix et données d'élèves demanderont aussi une analyse de la Loi 25.
