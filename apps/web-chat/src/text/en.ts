import { NAME_MAX_LENGTH, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../api/generated";

const passwordLength = `A password has between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`;

/** Every sentence that students see. Each other language has the same shape. */
export const en = {
  appName: "EasyLearn",
  /** The language, named in itself. */
  languageName: "English",
  language: "Language",

  loading: "Loading…",

  unreachable: {
    title: "The server isn’t responding",
    explanation: "Check your connection, then try again.",
    retry: "Try again",
  },

  auth: {
    welcome: "Your notes, explained.",
    google: "Continue with Google",
    or: "or",
    signIn: "Sign in",
    signUp: "Create my account",
    toSignUp: "No account yet?",
    toSignUpAction: "Create an account",
    toSignIn: "Already have an account?",
    toSignInAction: "Sign in",
    name: "Name",
    email: "Email",
    password: "Password",
    passwordHint: `At least ${PASSWORD_MIN_LENGTH} characters.`,
  },

  sidebar: {
    label: "Chats",
    open: "Open menu",
    close: "Close menu",
    newConversation: "New chat",
    newConversationIn: (subject: string) => `New chat in ${subject}`,
    search: "Search",
    noResult: "No chats found.",
    withoutSubject: "No subject",
    addSubject: "Add a subject",
    options: (name: string) => `Options for ${name}`,
    rename: "Rename",
    remove: "Delete",
    settings: "Settings",
    signOut: "Sign out",
    accountMenu: "Account menu",
  },

  dialog: {
    cancel: "Cancel",
    save: "Save",
    remove: "Delete",
    newSubject: "New subject",
    renameSubject: "Rename subject",
    subjectName: "Subject name",
    renameConversation: "Rename chat",
    conversationName: "Chat name",
    removeSubject: (name: string) => `Delete ${name}?`,
    removeSubjectWarning: "All its chats will be deleted. This can’t be undone.",
    removeConversation: "Delete this chat?",
    removeConversationWarning: (title: string) => `“${title}” will be deleted. This can’t be undone.`,
  },

  study: {
    chat: "Chat",
    board: "Whiteboard",
    quiz: "Quiz",
    code: "Code",
    tools: "Subject tools",
    attach: "Attach a file",
    removeFile: "Remove",
    startThread: "Reply in thread",
    thread: (n: number) => (n === 1 ? "1 reply" : `${n} replies`),
    reply: "Reply in this thread",
  },

  quiz: {
    difficulty: "Difficulty",
    levels: { all: "All", easy: "Easy", medium: "Medium" },
    count: "Number of questions",
    start: "Start",
    sampleNote: "Sample questions about derivatives.",
    step: (current: number, total: number) => `Question ${current} of ${total}`,
    score: (correct: number, total: number) => `Score: ${correct} of ${total}`,
    retryMissed: "Retry the missed questions",
    newQuiz: "New quiz",
    yourAnswer: "Your answer",
    hint: "Hint",
    hintLine: (hint: string) => `Hint: ${hint}`,
    right: "Correct.",
    answerIs: (answer: string) => `The answer is: ${answer}.`,
    page: (n: number) => `page ${n}`,
    check: "Check",
    next: "Next",
    samples: {
      q1: {
        prompt: "What does the derivative at a point represent?",
        choices: ["The area under the curve", "The slope of the tangent", "The maximum value"],
        explanation: "The derivative measures the rate of change at that point.",
        hints: ["Think of a line that touches the curve.", "It is about how steep it is."] as [string, string],
      },
      q2: {
        prompt: "For f(x) = x², what is f’(1)?",
        explanation: "f’(x) = 2x, so f’(1) = 2.",
        hints: ["Find f’(x) first.", "f’(x) = 2x."] as [string, string],
      },
      q3: {
        prompt: "For f(x) = x², at which x is the tangent horizontal?",
        explanation: "A horizontal tangent has a slope of zero: 2x = 0.",
        hints: ["What is the slope of a horizontal line?", "Solve f’(x) = 0."] as [string, string],
      },
    },
  },

  lesson: {
    speechLocale: "en-CA",
    board: "Whiteboard",
    progress: "Lesson progress",
    intro: "Press Play to start the lesson.",
    hint: "Hint",
    play: "Play",
    pause: "Pause",
    resume: "Continue",
    voice: "Voice",
    script: {
      curve: "Let’s start with a curve, f of x equals x squared.",
      tangent: "At x equals 1, this line just touches the curve. Its slope is the derivative.",
      question: "Before we go on: what do you think the slope is at x equals 0?",
      questionHint: "Look at how flat the curve is there.",
      questionLabel: "Slope at x = 0?",
      answer: "The slope there is zero: the tangent is horizontal.",
    },
  },

  codeEditor: {
    languages: "Programming language",
    other: "Other",
    importFile: "Import a file",
    tooBig: "Files can be 200 KB at most.",
    notText: "This file isn’t a text file.",
    replace: "Replace the code?",
    placeholder: "Write or paste your code, or drop a file here.",
    copy: "Copy for the tutor",
    copied: "Copied. Paste it into a chat.",
    copyFailed: "Couldn’t copy.",
    prompt: (language: string, code: string) => `Explain or fix this code (${language}):\n${code}`,
  },

  chat: {
    cut: "The answer was cut off.",
    retry: "Try again",
    source: (name: string, page: number) => `Source: ${name}, page ${page}`,
    greeting: (name: string) => `What are we learning, ${name}?`,
    placeholder: "Ask your question",
    send: "Send",
    copy: "Copy",
    copied: "Copied",
    student: "You",
    tutor: "Tutor",
    thinking: "The tutor is thinking…",
    demo: "Simulated answers: the real tutor is coming soon.",
    demoAnswer: (question: string) =>
      `Simulated answer to “${question}”.\n\nThe real tutor isn’t connected yet. It will help you find the answer step by step.`,
    notSaved: "Your chats aren’t being saved: this browser’s storage is full or blocked.",
    notFound: "This chat doesn’t exist, or no longer does.",
  },

  /** Languages come as this language names them, such as "French". */
  dictation: {
    start: "Dictate",
    stop: "Stop dictating",
    waiting: "Waiting for your browser… allow the microphone if it asks.",
    listening: (language: string) => `Listening in ${language}.`,
    speak: (language: string) => `Speak ${language}`,
    privacy:
      "Your browser may send your voice to a company, such as Google for Chrome, to turn it into text.",
  },

  settings: {
    title: "Settings",
    back: "Back",
    account: "Account",
    password: "Password",
    currentPassword: "Current password",
    newPassword: "New password",
    passwordEffect: "Your other devices will be signed out.",
    changePassword: "Change password",
    passwordChanged: "Password changed.",
    googleAccount: "You sign in with Google.",
    deletion: "Delete account",
    deletionWarning:
      "Your account and the chats kept in this browser will be deleted. This can’t be undone.",
    deletionConfirm: "Delete for good?",
    delete: "Delete my account",
  },

  /** By error code, from the API, from `/login?error=`, from a form or from the browser's speech recognition. */
  errors: {
    wrong_credentials: "Wrong email or password.",
    wrong_password: "Wrong password.",
    missing_password: "Enter your password.",
    email_taken: "This email already has an account. Sign in the way you signed up.",
    google_cancelled: "Google sign-in cancelled.",
    google_failed: "Signing in with Google didn’t work. Try again.",
    invalid_name: `Enter your name, in ${NAME_MAX_LENGTH} characters at most.`,
    invalid_email: "This email isn’t valid.",
    invalid_password: passwordLength,
    invalid_current_password: passwordLength,
    invalid_new_password: passwordLength,
    database_unavailable: "The service is unavailable. Try again in a moment.",
    unreachable: "The server isn’t responding. Try again in a moment.",
    "not-allowed": "Your microphone is blocked. Allow it for this site in your browser, then try again.",
    "audio-capture": "No microphone found. Plug one in, then try again.",
    "service-not-allowed": "Your browser doesn’t allow dictation here. Try Chrome or Edge.",
    network: "Dictation isn’t responding. Check your connection, then try again.",
    "language-not-supported": "Your browser can’t take dictation in this language.",
    unknown: "Something went wrong. Try again.",
  },
};

export type Text = typeof en;
