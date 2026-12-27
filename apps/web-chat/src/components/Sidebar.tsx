import {
  ChevronRight,
  Ellipsis,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  SquarePen,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useMatch, useNavigate, useSearchParams } from "react-router-dom";
import type { Account } from "../api/auth";
import type { Conversation, Conversations, Subject } from "../features/chat/conversations";
import { useText } from "../text/useText";
import { AccountMenu } from "./AccountMenu";
import { ConfirmDialog, NameDialog } from "./Dialog";
import { Menu } from "./Menu";
import "./Sidebar.css";

type Props = {
  account: Account;
  conversations: Conversations;
  /** Fold the bar, or close the drawer on a phone. */
  onClose: () => void;
};

/** What the open dialog is about. */
type Task =
  | { type: "addSubject" }
  | { type: "renameSubject" | "removeSubject"; subject: Subject }
  | { type: "renameConversation" | "removeConversation"; conversation: Conversation };

export function Sidebar({ account, conversations: kept, onClose }: Props) {
  const text = useText();
  const [query, setQuery] = useState("");
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const [task, setTask] = useState<Task | null>(null);

  const newLink = useFocusAfterDialog(task !== null);

  // What was just added must show, whatever was searched for.
  const count = kept.subjects.length + kept.conversations.length;
  const [lastCount, setLastCount] = useState(count);
  if (count !== lastCount) {
    setLastCount(count);
    if (count > lastCount) setQuery("");
  }

  const isSearching = query.trim() !== "";
  const found = findConversations(kept, query);
  const withoutSubject = found.filter(({ subjectId }) => subjectId === null);

  function toggle(subjectId: string) {
    const next = new Set(folded);
    if (!next.delete(subjectId)) next.add(subjectId);
    setFolded(next);
  }

  return (
    <nav className="Sidebar" aria-label={text.sidebar.label}>
      <div className="Sidebar-top">
        <span className="Sidebar-name">{text.appName}</span>
        <button type="button" className="icon" aria-label={text.sidebar.close} onClick={onClose}>
          <PanelLeftClose size={18} />
        </button>
      </div>

      <Link ref={newLink} to="/" className="Sidebar-new">
        <SquarePen size={18} />
        {text.sidebar.newConversation}
      </Link>

      <nav aria-label="Outils">
        <NavLink to="/tableau" className="Sidebar-new">Tableau blanc</NavLink>
        <NavLink to="/code" className="Sidebar-new">Code</NavLink>
        <NavLink to="/pdf" className="Sidebar-new">PDF</NavLink>
      </nav>

      <div className="Sidebar-search">
        <Search size={18} />
        <input
          type="search"
          aria-label={text.sidebar.search}
          placeholder={text.sidebar.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="Sidebar-list">
        {kept.subjects.map((subject) => {
          const inside = found.filter(({ subjectId }) => subjectId === subject.id);
          if (isSearching && inside.length === 0) return null;
          return (
            <SubjectGroup
              key={subject.id}
              subject={subject}
              conversations={inside}
              // What was found must show, even in a folded subject.
              isOpen={isSearching || !folded.has(subject.id)}
              onToggle={() => toggle(subject.id)}
              onTask={setTask}
            />
          );
        })}

        {withoutSubject.length > 0 && (
          <section>
            <h2 className="Sidebar-heading">{text.sidebar.withoutSubject}</h2>
            <ConversationList conversations={withoutSubject} onTask={setTask} />
          </section>
        )}

        {isSearching && found.length === 0 && (
          <p className="Sidebar-empty" role="status">
            {text.sidebar.noResult}
          </p>
        )}

        <button
          type="button"
          className="Sidebar-add"
          onClick={() => setTask({ type: "addSubject" })}
        >
          <Plus size={18} />
          {text.sidebar.addSubject}
        </button>
      </div>

      <div className="Sidebar-account">
        <AccountMenu account={account} />
      </div>

      {task && <TaskDialog task={task} kept={kept} onClose={() => setTask(null)} />}
    </nav>
  );
}

/** Gives the focus to the result when a dialog closes and what opened it is gone. */
function useFocusAfterDialog(isOpen: boolean) {
  const fallback = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    const hasNoFocus = document.activeElement === document.body;
    if (wasOpen.current && !isOpen && hasNoFocus) fallback.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);
  return fallback;
}

type SubjectGroupProps = {
  subject: Subject;
  conversations: Conversation[];
  isOpen: boolean;
  onToggle: () => void;
  onTask: (task: Task) => void;
};

function SubjectGroup({ subject, conversations, isOpen, onToggle, onTask }: SubjectGroupProps) {
  const text = useText();
  const newConversation = text.sidebar.newConversationIn(subject.name);
  return (
    <section>
      <div className="Sidebar-row">
        <h2 className="Sidebar-subject">
          <button type="button" aria-expanded={isOpen} title={subject.name} onClick={onToggle}>
            <ChevronRight size={18} />
            <span className="dot" style={{ backgroundColor: subject.color }} />
            <span className="Sidebar-title">{subject.name}</span>
          </button>
        </h2>
        <Options
          name={subject.name}
          onRename={() => onTask({ type: "renameSubject", subject })}
          onRemove={() => onTask({ type: "removeSubject", subject })}
        />
        <Link
          to={`/?subject=${encodeURIComponent(subject.id)}`}
          className="Sidebar-small"
          aria-label={newConversation}
          title={newConversation}
        >
          <Plus size={18} />
        </Link>
      </div>
      {isOpen && <ConversationList conversations={conversations} onTask={onTask} />}
    </section>
  );
}

type ConversationListProps = { conversations: Conversation[]; onTask: (task: Task) => void };

function ConversationList({ conversations, onTask }: ConversationListProps) {
  if (conversations.length === 0) return null;
  return (
    <ul className="Sidebar-conversations">
      {conversations.map((conversation) => (
        <li key={conversation.id} className="Sidebar-row">
          <NavLink
            to={`/c/${encodeURIComponent(conversation.id)}`}
            className="Sidebar-conversation Sidebar-title"
            title={conversation.title}
          >
            {conversation.title}
          </NavLink>
          <Options
            name={conversation.title}
            onRename={() => onTask({ type: "renameConversation", conversation })}
            onRemove={() => onTask({ type: "removeConversation", conversation })}
          />
        </li>
      ))}
    </ul>
  );
}

type OptionsProps = { name: string; onRename: () => void; onRemove: () => void };

function Options({ name, onRename, onRemove }: OptionsProps) {
  const text = useText();
  return (
    <Menu
      label={text.sidebar.options(name)}
      className="Sidebar-small Sidebar-options"
      items={[
        { label: text.sidebar.rename, icon: Pencil, onSelect: onRename },
        { label: text.sidebar.remove, icon: Trash2, onSelect: onRemove, danger: true },
      ]}
    >
      <Ellipsis size={18} />
    </Menu>
  );
}

type TaskDialogProps = { task: Task; kept: Conversations; onClose: () => void };

function TaskDialog({ task, kept, onClose }: TaskDialogProps) {
  const text = useText();
  const leaveRemoved = useLeaveRemoved(kept.conversations);

  function finish(action: () => void) {
    action();
    onClose();
  }

  switch (task.type) {
    case "addSubject":
      return (
        <NameDialog
          title={text.dialog.newSubject}
          label={text.dialog.subjectName}
          onSave={(name) => finish(() => kept.addSubject(name))}
          onClose={onClose}
        />
      );
    case "renameSubject":
      return (
        <NameDialog
          title={text.dialog.renameSubject}
          label={text.dialog.subjectName}
          initialName={task.subject.name}
          onSave={(name) => finish(() => kept.renameSubject(task.subject.id, name))}
          onClose={onClose}
        />
      );
    case "removeSubject":
      return (
        <ConfirmDialog
          title={text.dialog.removeSubject(task.subject.name)}
          warning={text.dialog.removeSubjectWarning}
          action={text.dialog.remove}
          onConfirm={() =>
            finish(() => {
              leaveRemoved({ subjectId: task.subject.id });
              kept.removeSubject(task.subject.id);
            })
          }
          onClose={onClose}
        />
      );
    case "renameConversation":
      return (
        <NameDialog
          title={text.dialog.renameConversation}
          label={text.dialog.conversationName}
          initialName={task.conversation.title}
          onSave={(title) => finish(() => kept.renameConversation(task.conversation.id, title))}
          onClose={onClose}
        />
      );
    case "removeConversation":
      return (
        <ConfirmDialog
          title={text.dialog.removeConversation}
          warning={text.dialog.removeConversationWarning(task.conversation.title)}
          action={text.dialog.remove}
          onConfirm={() =>
            finish(() => {
              leaveRemoved({ conversationId: task.conversation.id });
              kept.removeConversation(task.conversation.id);
            })
          }
          onClose={onClose}
        />
      );
  }
}

type Removed = { conversationId: string } | { subjectId: string };

/** Goes to a new conversation if the page shows what is being removed. */
function useLeaveRemoved(conversations: Conversation[]): (removed: Removed) => void {
  const navigate = useNavigate();
  const shownId = useMatch("/c/:id")?.params.id;
  const [search] = useSearchParams();
  const shownSubjectId =
    conversations.find(({ id }) => id === shownId)?.subjectId ?? search.get("subject");

  return (removed) => {
    const isShown =
      "conversationId" in removed
        ? removed.conversationId === shownId
        : removed.subjectId === shownSubjectId;
    // `replace`: the back button must not lead to what no longer exists.
    if (isShown) navigate("/", { replace: true });
  };
}

/** By their title, or by the name of their subject. */
function findConversations(
  { subjects, conversations }: Conversations,
  query: string,
): Conversation[] {
  const matches = (words: string) => simplify(words).includes(simplify(query));
  const inside = new Set<string | null>(
    subjects.filter(({ name }) => matches(name)).map(({ id }) => id),
  );
  return conversations.filter(({ title, subjectId }) => matches(title) || inside.has(subjectId));
}

/** "Équations" is found with "equa". */
function simplify(words: string): string {
  return words.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
