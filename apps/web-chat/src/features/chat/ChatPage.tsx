import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Account } from "../../api/auth";
import { type Language, useText } from "../../text/useText";
import "./ChatPage.css";
import { type BoxProps, Composer } from "./Composer";
import type { Conversation, Conversations } from "./conversations";
import { Message } from "./Message";
import type { Tutor } from "./useTutor";

type Props = { account: Account; conversations: Conversations; tutor: Tutor };

/** `/` is a new conversation, in the subject of `?subject=<id>` if there is one. `/c/:id` is an existing one. */
export function ChatPage({ account, conversations, tutor }: Props) {
  const text = useText();
  const { id } = useParams();
  const field = useFieldFocus();
  // Here, so that it survives the first question, which replaces the box.
  const dictationLanguage = useState<Language | null>(null);
  const box = { ref: field.ref, focusField: field.focus, dictationLanguage };
  const conversation = conversations.conversations.find((one) => one.id === id);
  const isThinking = conversation !== undefined && tutor.isThinking(conversation.id);
  return (
    <main className="ChatPage">
      {id === undefined ? (
        <NewConversation account={account} conversations={conversations} tutor={tutor} box={box} />
      ) : conversation === undefined ? (
        <div className="ChatPage-new">
          <h1>{text.chat.notFound}</h1>
          <Link to="/">{text.sidebar.newConversation}</Link>
        </div>
      ) : (
        <ExistingConversation
          isSaved={conversations.isSaved}
          // A draft and a scroll position belong to one conversation.
          key={id}
          conversation={conversation}
          isThinking={isThinking}
          onSend={(question) => {
            void tutor.ask(conversation, question);
            // The send button had it, and is now disabled.
            field.focus();
          }}
          box={box}
        />
      )}
      {/* Always there: screen readers announce a change, not a text that arrives with its page. */}
      <p className="visually-hidden" role="status">
        {isThinking ? text.chat.thinking : !conversations.isSaved && text.chat.notSaved}
      </p>
    </main>
  );
}

type WithBox = { box: BoxProps };

function NewConversation({ account, conversations, tutor, box }: Props & WithBox) {
  const text = useText();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const subject = conversations.subjects.find((one) => one.id === search.get("subject"));

  function start(question: string) {
    const conversation = conversations.addConversation(question, subject?.id ?? null);
    void tutor.ask(conversation, question);
    navigate(`/c/${conversation.id}`);
  }

  return (
    <div className="ChatPage-new">
      <h1>{text.chat.greeting(firstName(account.name))}</h1>
      {subject && (
        <p className="ChatPage-subject">
          <span className="dot" style={{ backgroundColor: subject.color }} />
          {subject.name}
        </p>
      )}
      <ComposerWithNote
        isThinking={false}
        isSaved={conversations.isSaved}
        onSend={start}
        box={box}
      />
    </div>
  );
}

type ExistingProps = {
  conversation: Conversation;
  isThinking: boolean;
  isSaved: boolean;
  onSend: (question: string) => void;
} & WithBox;

function ExistingConversation({
  conversation,
  isThinking,
  isSaved,
  onSend,
  box,
}: ExistingProps) {
  const text = useText();
  const { scrollerRef, contentRef, follow } = useFollowNewMessages();

  return (
    <>
      <h1 className="ChatPage-title">{conversation.title}</h1>
      <div className="ChatPage-scroller" ref={scrollerRef}>
        <div className="ChatPage-messages" ref={contentRef}>
          <div className="ChatPage-list" aria-live="polite" aria-relevant="additions">
            {conversation.messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
          </div>
          {isThinking && (
            <p className="ChatPage-thinking" aria-hidden="true">
              {text.chat.thinking}
            </p>
          )}
        </div>
      </div>
      <div className="ChatPage-bottom">
        <ComposerWithNote
          isThinking={isThinking}
          isSaved={isSaved}
          onSend={(question) => {
            follow();
            onSend(question);
          }}
          box={box}
        />
      </div>
    </>
  );
}

type ComposerWithNoteProps = {
  isThinking: boolean;
  isSaved: boolean;
  onSend: (question: string) => void;
} & WithBox;

function ComposerWithNote({ isThinking, isSaved, onSend, box }: ComposerWithNoteProps) {
  const text = useText();
  return (
    <div className="ChatPage-composer">
      <Composer isThinking={isThinking} onSend={onSend} {...box} />
      {!isSaved && (
        // Hidden from screen readers, which the page tells.
        <p className="hint ChatPage-note" aria-hidden="true">
          {text.chat.notSaved}
        </p>
      )}
      <p className="hint ChatPage-note">{text.chat.demo}</p>
    </div>
  );
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Gives the focus to the field each time a conversation opens. */
function useFieldFocus() {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Changes even for a link to the page already shown, such as "new conversation".
  const { key } = useLocation();

  const focus = useCallback(() => {
    // On a touch screen, the keyboard would cover half of the conversation.
    if (!matchMedia("(pointer: coarse)").matches) ref.current?.focus();
  }, []);

  useEffect(focus, [key, focus]);

  return { ref, focus };
}

/** Keeps the end of the conversation in view, unless the student scrolled up to read. */
function useFollowNewMessages() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isFollowing = useRef(true);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;

    let lastTop = 0;
    const noteScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      if (scrollHeight - scrollTop - clientHeight < 48) isFollowing.current = true;
      // Only going up means reading: a new message also moves the end away.
      else if (scrollTop < lastTop) isFollowing.current = false;
      lastTop = scrollTop;
    };
    // Sizes change with a message, but also with the window and with a field that grows.
    const observer = new ResizeObserver(() => {
      if (isFollowing.current) scroller.scrollTop = scroller.scrollHeight;
    });
    scroller.addEventListener("scroll", noteScroll);
    observer.observe(scroller);
    observer.observe(content);
    return () => {
      scroller.removeEventListener("scroll", noteScroll);
      observer.disconnect();
    };
  }, []);

  return {
    scrollerRef,
    contentRef,
    follow: () => {
      isFollowing.current = true;
    },
  };
}
