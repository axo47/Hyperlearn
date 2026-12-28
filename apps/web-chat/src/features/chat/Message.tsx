import { Check, Copy } from "lucide-react";
import { urlOf } from "./attachments";
import { useEffect, useState } from "react";
import { useText } from "../../text/useText";
import type { Message as MessageData } from "./conversations";
import "./Message.css";

const COPIED_SHOWN_MS = 2000;

export function Message({ message }: { message: MessageData }) {
  const text = useText();
  const { copied, copy } = useCopy(message.text);
  return (
    <div className={`Message Message-${message.author}`}>
      {/* The bubble already shows it to the eye. */}
      <span className="visually-hidden">{text.chat[message.author]}</span>
      {message.text && <p className="Message-text">{message.text}</p>}
      {message.source && (
        <p className="Message-source">{text.chat.source(message.source.name, message.source.page)}</p>
      )}
      {message.files?.map((file) => (
        <a key={file.id} className="Message-file" href={urlOf(file.id)} target="_blank" rel="noreferrer">
          {file.name}
        </a>
      ))}
      <button type="button" className="Message-copy" onClick={copy}>
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? text.chat.copied : text.chat.copy}
      </button>
    </div>
  );
}

function useCopy(content: string) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
    } catch {
      // Missing or refused by the browser: "copied" does not show, and the text can still be selected.
    }
  }

  return { copied, copy };
}
