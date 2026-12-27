# Hyperlearn

Un professeur virtuel qui explique, dessine, anime et **pose des questions**, en direct.

On utilise tous l'IA pour réviser, mais on y perd l'échange avec un professeur. Une étude sur près de mille lycéens le confirme : avec un chatbot classique, les notes [baissent de 17 % une fois l'outil retiré](https://doi.org/10.1073/pnas.2422633122). Avec une IA conçue comme un tuteur, cet effet est largement atténué.

**État du projet :** le professeur n'existe pas encore. Ce dépôt contient de quoi le mesurer : benchmarks, évaluations, CI/CD et bibliographie.

## Démarrer

Il faut macOS ou Linux, `git` et [uv](https://docs.astral.sh/uv/).

```bash
./scripts/setup.sh                  # outils + benchmarks légers (environ 60 Mo)
uv run hyperlearn ai status         # quelles IA sont connectées ?
uv run hyperlearn ai install        # installer les CLI manquantes (demande confirmation)
uv run hyperlearn ai login          # se connecter à ses abonnements
uv run hyperlearn ai ping           # envoyer un vrai message à chacune
```

## Tester le professeur

Les évaluations utilisent [Inspect AI](https://inspect.aisi.org.uk/), le cadre open source de l'AI Security Institute britannique.

```bash
# 12 situations en français, notées par des règles
uv run inspect eval hyperlearn/tutor_fr --model claude-cli/haiku

# Vrais dialogues, notés par un second modèle
uv run inspect eval hyperlearn/tutor_judge --limit 10 \
  --model claude-cli/haiku --model-role grader=claude-cli/sonnet

# Le juge est-il d'accord avec des humains ?
uv run inspect eval hyperlearn/judge_calibration --limit 40 --model claude-cli/sonnet

uv run inspect view                 # explorer les résultats dans le navigateur
```

Modèles possibles : `claude-cli/…`, `codex-cli/…`, `agy-cli/…` (Gemini), `grok-cli/…`, `opencode-cli/…`. Le nom `default` laisse la CLI choisir. Garde `--limit` : chaque cas consomme ton quota. Deux appels tournent en même temps ; pour changer, ajoute `-M parallel=4`.

### Peut-on faire confiance au juge ?

Pas encore entièrement. Accord avec les annotations humaines de MRBench, mesuré le 24 décembre 2026 sur 40 cas (kappa : 1 = accord parfait, 0 = hasard) :

| Critère | Haiku | Sonnet |
| --- | ---: | ---: |
| Révèle la réponse | 0,65 | 1,00 |
| Reconnaît l'erreur | 0,11 | 0,21 |
| Donne une aide utile | 0,21 | 0,22 |
| Dit quoi faire ensuite | 0,16 | 0,30 |

On peut donc s'appuyer sur « révèle la réponse ». Les trois autres critères restent indicatifs tant que la grille du juge n'est pas améliorée. L'échantillon est petit : relance avec une limite plus haute avant de décider quoi que ce soit.

## Benchmarks

```bash
uv run hyperlearn bench list
uv run hyperlearn bench install video voice
```

| Profil | Question posée | Contenu | Taille |
| --- | --- | --- | ---: |
| `core` | Sait-il enseigner ? | MathTutorBench, StepVerify, MRBench, MathDial, TutorBench (échantillon), ConvoLearn, TheoremExplainBench | 60 Mo |
| `video` | Sait-il animer et expliquer une vidéo ? | MMMC, Code2Video, TheoremExplainAgent, Video-MMLU, Code2Video-Compass | 620 Mo |
| `voice` | Sait-il converser en direct ? | Full-Duplex-Bench | 330 Mo |
| `heavy` | Versions complètes, avec vidéos | EduBench, TutorBench, Video-MMLU, MMMC, Video-MMMU | 28 Go |

Le script refuse de remplir le disque. Pour `heavy`, installe un identifiant à la fois. Sources, révisions et licences sont dans [`benchmarks/registry.toml`](benchmarks/registry.toml). Certaines interdisent l'usage commercial et d'autres ne précisent rien : à vérifier avant tout usage au-delà de la recherche.

**Ce qui est branché :** seuls MathTutorBench et MRBench alimentent nos évaluations. Les autres sont téléchargés, mais se lancent avec leur propre code. Nos scores ne sont pas comparables au classement officiel de MathTutorBench, qui utilise un autre modèle de notation.

**Ce qui manque :** nous n'avons trouvé aucun benchmark public pour un professeur qui parle et dessine en même temps, en direct. Il faudra créer le nôtre, avec au minimum le délai avant le premier trait, l'écart entre la voix et le dessin, et la réaction quand l'élève interrompt.

## Autres outils MLOps

| Outil | Quand l'ajouter |
| --- | --- |
| [promptfoo](https://www.promptfoo.dev/) | Pour attaquer le professeur : élève qui insiste, contournement des consignes |
| [MLflow](https://mlflow.org/) | Dès qu'on entraîne ou qu'on compare beaucoup de versions |
| [DeepEval](https://github.com/confident-ai/deepeval) | Alternative à Inspect, écrite comme des tests pytest |

## Abonnements : ce qui est permis

Hyperlearn appelle les CLI officielles, non modifiées, avec **ton** compte, sur **ta** machine. Il retire les clés API de leur environnement pour éviter une facturation à l'usage.

- **Claude.** Anthropic [interdit](https://code.claude.com/docs/en/legal-and-compliance) de proposer la connexion Claude.ai dans une application tierce, ou d'y faire passer les requêtes de ses utilisateurs. Si Hyperlearn est distribué, il faudra des clés API.
- **Gemini.** Google a coupé Gemini CLI pour les comptes individuels ; `agy` (Antigravity CLI) le remplace. [Ses conditions](https://antigravity.google/terms) autorisent le mode sans interface, mais pas de s'en servir comme simple relais vers le modèle pour un autre agent. Reste sur de petites évaluations personnelles.
- **Codex, Grok, OpenCode.** Vérifie leurs conditions avant tout usage au-delà du test personnel.

## CI/CD et sécurité

À chaque push : lint, tests, évaluations avec un faux modèle, puis recherche de secrets, de failles et de dépendances vulnérables. Chaque lundi, la CI vérifie aussi que les sources des benchmarks existent toujours. Pour publier une version, pousse une étiquette `v0.1.0` : la release sort seulement si tout est vert. Détails dans [SECURITY.md](SECURITY.md).

```bash
uv run pytest && uv run ruff check .
```

## Recherche

[23 articles commentés](papers/README.md), de la pédagogie au dessin synchronisé avec la voix.

## Licence

Code sous [licence MIT](LICENSE). Les benchmarks et les articles gardent leur propre licence.
