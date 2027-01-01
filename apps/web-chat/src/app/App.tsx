import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import type { Account } from "../api/auth";
import { AuthPage } from "../features/auth/AuthPage";
import { useAccount } from "../features/auth/useAccount";
import { ChatPage } from "../features/chat/ChatPage";
import { useConversations } from "../features/chat/useConversations";
import { useTutor } from "../features/chat/useTutor";
import { SettingsPage } from "../features/settings/SettingsPage";
import { useLanguage, useText } from "../text/useText";
import { Shell } from "./Shell";
import { QuizPage } from "../features/practice/QuizPage";
import { ToolRoute } from "../features/tools/ToolRoute";
import { CodePage } from "../features/tools/CodePage";
import { LessonPage } from "../features/tools/LessonPage";

export function App() {
  const text = useText();
  const language = useLanguage();
  const state = useAccount();

  // Screen readers choose their voice with it.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  switch (state.status) {
    case "loading":
      return <Loading />;
    case "unreachable":
      return (
        <main className="notice">
          <h1>{text.unreachable.title}</h1>
          <p>{text.unreachable.explanation}</p>
          <button className="primary" onClick={state.retry}>
            {text.unreachable.retry}
          </button>
        </main>
      );
    case "signedOut":
      return (
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      );
    case "signedIn":
      // The key starts everything afresh when another student signs in.
      return <SignedIn key={state.account.email} account={state.account} />;
  }
}

const LOADING_SHOWN_AFTER_MS = 500;

/** Says so only when it lasts: most of the time, a text would just flash. */
function Loading() {
  const text = useText();
  const [isLong, setLong] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLong(true), LOADING_SHOWN_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="notice" aria-busy="true">
      <p role="status">{isLong && text.loading}</p>
    </main>
  );
}

function SignedIn({ account }: { account: Account }) {
  // Here rather than in a page, so that an answer still arrives after changing pages.
  const conversations = useConversations(account.email);
  const tutor = useTutor(conversations);
  const chat = <ChatPage account={account} conversations={conversations} tutor={tutor} />;
  return (
    <Shell account={account} conversations={conversations}>
      <Routes>
        <Route path="/" element={chat} />
        <Route path="/c/:id" element={chat} />
        <Route path="/settings" element={<SettingsPage account={account} />} />
        <Route path="/quiz" element={<ToolRoute subjects={conversations.subjects}><QuizPage /></ToolRoute>} />
        <Route path="/tableau" element={<ToolRoute subjects={conversations.subjects}><LessonPage /></ToolRoute>} />
        <Route path="/code" element={<ToolRoute subjects={conversations.subjects}><CodePage /></ToolRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
