/** What a student keeps: subjects, and conversations inside or outside them. */

export type Message = { id: string; author: "student" | "tutor"; text: string;
  files?: Attachment[];
  /** The page of the notes that the tutor cites. */
  source?: { name: string; page: number };
  /** The thread under a question. */
  replies?: Message[];
};

export type Attachment = { id: string; name: string };

export type Subject = { id: string; name: string; color: string };

export type Conversation = {
  id: string;
  title: string;
  /** `null` for a conversation outside every subject. */
  subjectId: string | null;
  messages: Message[];
};

export type Conversations = {
  subjects: Subject[];
  /** The most recent first. */
  conversations: Conversation[];
  /** False while the browser refuses to keep them: they will be gone once the page is closed. */
  isSaved: boolean;
  addSubject: (name: string) => void;
  renameSubject: (id: string, name: string) => void;
  /** Also removes its conversations. */
  removeSubject: (id: string) => void;
  /** The title comes from the first question. */
  addConversation: (firstQuestion: string, subjectId: string | null) => Conversation;
  renameConversation: (id: string, title: string) => void;
  removeConversation: (id: string) => void;
  /** Does nothing if the conversation was removed meanwhile. */
  addMessage: (conversationId: string, message: Message, parentId?: string) => void;
};
