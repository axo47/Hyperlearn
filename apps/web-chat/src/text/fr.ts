import { NAME_MAX_LENGTH, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../api/generated";
import { en, type Text } from "./en";

const passwordLength = `Un mot de passe a entre ${PASSWORD_MIN_LENGTH} et ${PASSWORD_MAX_LENGTH} caractères.`;

/** `\u00a0` is a space that does not break the line, where a sign could end up alone on the next one. */
export const fr: Text = {
  appName: en.appName,
  languageName: "Français",
  language: "Langue",

  loading: "Chargement…",

  unreachable: {
    title: "Le serveur ne répond pas",
    explanation: "Vérifie ta connexion, puis réessaie.",
    retry: "Réessayer",
  },

  auth: {
    welcome: "Tes cours, expliqués.",
    google: "Continuer avec Google",
    or: "ou",
    signIn: "Se connecter",
    signUp: "Créer mon compte",
    toSignUp: "Pas encore de compte\u00a0?",
    toSignUpAction: "Créer un compte",
    toSignIn: "Déjà un compte\u00a0?",
    toSignInAction: "Se connecter",
    name: "Nom",
    email: "Courriel",
    password: "Mot de passe",
    passwordHint: `Au moins ${PASSWORD_MIN_LENGTH} caractères.`,
  },

  sidebar: {
    label: "Conversations",
    open: "Ouvrir le menu",
    close: "Fermer le menu",
    newConversation: "Nouvelle discussion",
    newConversationIn: (subject: string) => `Nouvelle discussion en ${subject}`,
    search: "Rechercher",
    noResult: "Aucune discussion trouvée.",
    withoutSubject: "Sans matière",
    addSubject: "Ajouter une matière",
    options: (name: string) => `Options de ${name}`,
    rename: "Renommer",
    remove: "Supprimer",
    settings: "Paramètres",
    signOut: "Se déconnecter",
    accountMenu: "Menu du compte",
  },

  dialog: {
    cancel: "Annuler",
    save: "Enregistrer",
    remove: "Supprimer",
    newSubject: "Nouvelle matière",
    renameSubject: "Renommer la matière",
    subjectName: "Nom de la matière",
    renameConversation: "Renommer la discussion",
    conversationName: "Nom de la discussion",
    removeSubject: (name: string) => `Supprimer ${name}\u00a0?`,
    removeSubjectWarning: "Toutes ses discussions seront supprimées. C’est définitif.",
    removeConversation: "Supprimer cette discussion\u00a0?",
    removeConversationWarning: (title: string) => `«\u00a0${title}\u00a0» sera supprimée. C’est définitif.`,
  },

  study: {
    chat: "Discussion",
    board: "Tableau blanc",
    quiz: "Quiz",
    code: "Code",
    tools: "Outils de la matière",
    attach: "Joindre un fichier",
    removeFile: "Retirer",
    startThread: "Ouvrir un fil",
    thread: (n: number) => (n === 1 ? "1 réponse" : `${n} réponses`),
    reply: "Répondre dans ce fil",
  },

  chat: {
    cut: "La réponse a été coupée.",
    retry: "Réessayer",
    source: (name: string, page: number) => `Source : ${name}, page ${page}`,
    greeting: (name: string) => `Qu’est-ce qu’on apprend, ${name}\u00a0?`,
    placeholder: "Pose ta question",
    send: "Envoyer",
    copy: "Copier",
    copied: "Copié",
    student: "Toi",
    tutor: "Tuteur",
    thinking: "Le tuteur réfléchit…",
    demo: "Réponses simulées\u00a0: le vrai tuteur arrive bientôt.",
    demoAnswer: (question: string) =>
      `Réponse simulée à «\u00a0${question}\u00a0».\n\nLe vrai tuteur n’est pas encore branché. Il t’aidera à trouver la réponse étape par étape.`,
    notSaved:
      "Tes discussions ne sont pas enregistrées\u00a0: le stockage de ce navigateur est plein ou bloqué.",
    notFound: "Cette discussion n’existe pas, ou plus.",
  },

  dictation: {
    start: "Dicter",
    stop: "Arrêter la dictée",
    waiting: "J’attends ton navigateur… autorise le micro s’il te le demande.",
    listening: (language: string) => `J’écoute en ${language}.`,
    speak: (language: string) => `Parler en ${language}`,
    privacy:
      "Ton navigateur peut envoyer ta voix à une entreprise, comme Google pour Chrome, pour la transcrire.",
  },

  settings: {
    title: "Paramètres",
    back: "Retour",
    account: "Compte",
    password: "Mot de passe",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe",
    passwordEffect: "Tes autres appareils seront déconnectés.",
    changePassword: "Changer le mot de passe",
    passwordChanged: "Mot de passe changé.",
    googleAccount: "Tu te connectes avec Google.",
    deletion: "Supprimer le compte",
    deletionWarning:
      "Ton compte et les discussions gardées dans ce navigateur seront supprimés. C’est définitif.",
    deletionConfirm: "Supprimer définitivement\u00a0?",
    delete: "Supprimer mon compte",
  },

  errors: {
    wrong_credentials: "Courriel ou mot de passe incorrect.",
    wrong_password: "Mot de passe incorrect.",
    missing_password: "Écris ton mot de passe.",
    email_taken: "Ce courriel a déjà un compte. Connecte-toi comme à ton inscription.",
    google_cancelled: "Connexion avec Google annulée.",
    google_failed: "La connexion avec Google n’a pas fonctionné. Réessaie.",
    invalid_name: `Écris ton nom, en ${NAME_MAX_LENGTH} caractères au plus.`,
    invalid_email: "Ce courriel n’est pas valide.",
    invalid_password: passwordLength,
    invalid_current_password: passwordLength,
    invalid_new_password: passwordLength,
    database_unavailable: "Le service est indisponible. Réessaie dans un instant.",
    unreachable: "Le serveur ne répond pas. Réessaie dans un instant.",
    "not-allowed": "Ton micro est bloqué. Autorise-le pour ce site dans ton navigateur, puis réessaie.",
    "audio-capture": "Aucun micro trouvé. Branches-en un, puis réessaie.",
    "service-not-allowed": "Ton navigateur n’autorise pas la dictée ici. Essaie Chrome ou Edge.",
    network: "La dictée ne répond pas. Vérifie ta connexion, puis réessaie.",
    "language-not-supported": "Ton navigateur ne prend pas en charge la dictée dans cette langue.",
    unknown: "Quelque chose n’a pas fonctionné. Réessaie.",
  },
};
