# Articles de recherche

Les PDF ne sont pas dans le dépôt : il est public, et beaucoup de licences interdisent de les redistribuer. Pour les récupérer dans `papers/pdf/` :

```bash
uv run hyperlearn papers download
```

La commande télécharge les articles arXiv et affiche les liens des autres, à ouvrir à la main.

**Par où commencer :** Bastani (pourquoi le projet a du sens), VoCa (le plus proche de ce qu'on veut construire), puis « Do LLM Tutors Actually Teach? » (comment ne pas se tromper en l'évaluant).

## Pourquoi un professeur plutôt qu'un chatbot

- [Generative AI without guardrails can harm learning](https://doi.org/10.1073/pnas.2422633122) (Bastani et al., PNAS, 2025). Près de mille lycéens. Avec une interface de type ChatGPT, les notes montent pendant l'usage, puis baissent de 17 % une fois l'outil retiré, par rapport aux élèves qui ne l'ont jamais eu. Une version conçue comme un tuteur atténue largement cet effet.
- [AI tutoring outperforms in-class active learning](https://doi.org/10.1038/s41598-025-97652-6) (Kestin et al., Scientific Reports, 2025). Essai contrôlé randomisé : un tuteur IA bien conçu fait mieux qu'un cours en apprentissage actif.
- [Test-Enhanced Learning](https://doi.org/10.1111/j.1467-9280.2006.01693.x) (Roediger et Karpicke, 2006). Se faire interroger ancre mieux les connaissances que relire, dès deux jours plus tard. C'est l'argument pour un professeur qui pose des questions.
- [The ICAP Framework](https://doi.org/10.1080/00461520.2014.965823) (Chi et Wylie, 2014). Classe l'engagement de l'élève, du plus faible au plus fort : passif, actif, constructif, interactif.
- [The Relative Effectiveness of Human Tutoring, Intelligent Tutoring Systems, and Other Tutoring Systems](https://doi.org/10.1080/00461520.2011.611369) (VanLehn, 2011). Compare tuteurs humains et logiciels. Les tuteurs qui réagissent à chaque étape s'approchent des humains.

## Dessiner en parlant

- [VoCa](https://arxiv.org/abs/2610.04706) (Ge et al., 2026). Un agent vocal qui crée des objets, annote et guide le regard sur un canevas pendant qu'il parle. Testé cinq jours avec 18 personnes. Principale difficulté : coordonner ce qui est dit et ce qui est montré.
- [Speech-Synchronized Whiteboard Generation](https://arxiv.org/abs/2603.25870) (Prasad et Mahapatra, 2026). 24 démonstrations Excalidraw avec la voix, où chaque trait est horodaté à la milliseconde. Utile pour notre format de tableau.
- [Interactive Sketchpad](https://arxiv.org/abs/2503.16434) (Chen et al., 2025). Tuteur qui combine explications et schémas pour résoudre un problème avec l'élève.
- [Proactive Agentic Whiteboards](https://arxiv.org/abs/2512.01234) (Ellawela et al., 2025). Un tableau qui écoute l'enseignant et propose de compléter ses schémas.

## Animer

- [Code2Video](https://arxiv.org/abs/2510.01174) (Chen et al., 2025). Génère des vidéos pédagogiques en écrivant du code plutôt que des pixels. Introduit le benchmark MMMC.
- [TheoremExplainAgent](https://arxiv.org/abs/2502.19400) (Ku et al., 2025). Vidéos Manim expliquant des théorèmes, et le benchmark TheoremExplainBench.
- [ManimCode](https://arxiv.org/abs/2611.08294) (Liang et al., 2026). Un modèle de 4 milliards de paramètres qui écrit, regarde et corrige ses animations. Le rendu réussit dans environ 97 % des cas. Piste sérieuse pour tourner en local.
- [See Before You Code](https://arxiv.org/abs/2605.15585) (Li et al., 2026). S'attaque aux défauts visuels courants : éléments qui se chevauchent, débordent ou restent à l'écran.

## Poser des questions

- [Discerning minds or generic tutors?](https://arxiv.org/abs/2508.06583) (Liu et al., 2025). Savoir poser des questions ne suffit pas : il faut adapter l'aide à l'état de l'élève.
- [Mitigating Scaffolding Collapse in Socratic Tutors](https://arxiv.org/abs/2607.19371) (Shao et al., 2026). Quand l'élève insiste, les tuteurs finissent par lâcher la réponse. À tester chez nous sur plusieurs tours.
- [Do LLM Tutors Actually Teach?](https://arxiv.org/abs/2610.15692) (Adak et al., 2026). Synthèse : on évalue souvent la pédagogie apparente, rarement l'apprentissage réel ou la mémorisation.
- [LearnLM](https://arxiv.org/abs/2412.16429) (Google, 2024). Apprendre à un modèle à suivre des consignes pédagogiques.

## Évaluer

- [MathTutorBench](https://arxiv.org/abs/2502.18940) (Macina et al., 2025). Évaluation automatique des capacités pédagogiques.
- [Unifying AI Tutor Evaluation](https://arxiv.org/abs/2412.09416) (Maurya et al., 2024). Les huit dimensions et les annotations humaines de MRBench. Notre grille en reprend quatre.
- [TutorBench](https://arxiv.org/abs/2510.02663) (Srinivasa et al., 2025). Une grille de correction propre à chaque cas.
- [Judging LLM-as-a-Judge](https://arxiv.org/abs/2306.05685) (Zheng et al., 2023). Les biais des modèles juges : ordre, longueur, préférence pour leurs propres réponses.
- [Full-Duplex-Bench v1.5](https://arxiv.org/abs/2507.23159) (Lin et al., 2025). Que fait une IA vocale quand on lui coupe la parole ?
- [Video-MMMU](https://arxiv.org/abs/2501.13826) (Hu et al., 2025). Mesure ce qu'un modèle apprend en regardant une vidéo.
