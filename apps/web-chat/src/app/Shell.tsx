import { PanelLeftOpen } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import type { Account } from "../api/auth";
import { Sidebar } from "../components/Sidebar";
import type { Conversations } from "../features/chat/conversations";
import { useText } from "../text/useText";
import "./Shell.css";

type Props = { account: Account; conversations: Conversations; children: ReactNode };

export function Shell({ account, conversations, children }: Props) {
  const text = useText();
  const { isPhone, isOpen, setOpen } = useSideBar();
  const side = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);
  const wasOpen = useRef(isOpen);

  function toggle(open: boolean) {
    toggled.current = true;
    setOpen(open);
  }

  // The button just used is gone: the focus goes to the one that undoes it.
  // After choosing a page in the drawer, only if that page did not take the focus.
  useEffect(() => {
    const isLost =
      wasOpen.current && !isOpen && !page.current?.contains(document.activeElement);
    wasOpen.current = isOpen;
    if (!toggled.current && !isLost) return;
    toggled.current = false;
    (isOpen ? side.current?.querySelector("button") : openButton.current)?.focus();
  }, [isOpen]);

  const isDrawerOpen = isPhone && isOpen;
  useEscape(isDrawerOpen, () => toggle(false));

  return (
    <div className="Shell">
      <div ref={side} className={isOpen ? "Shell-side" : "Shell-side Shell-closed"} inert={!isOpen}>
        <Sidebar account={account} conversations={conversations} onClose={() => toggle(false)} />
      </div>
      {isDrawerOpen && <div className="Shell-backdrop" onClick={() => toggle(false)} />}
      <div ref={page} className="Shell-page" inert={isDrawerOpen}>
        {(isPhone || !isOpen) && (
          <button
            ref={openButton}
            type="button"
            className="icon Shell-open"
            aria-label={text.sidebar.open}
            onClick={() => toggle(true)}
          >
            <PanelLeftOpen size={18} />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

/** On a computer, the bar stays as the student left it. On a phone, it is closed until asked for. */
function useSideBar() {
  const isPhone = useIsPhone();
  const [isFolded, setFolded] = useState(readFolded);
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  // While rendering, not in an effect: the page must be able to take the focus as soon as it shows.
  const { key } = useLocation();
  const [closedFor, setClosedFor] = useState({ key, isPhone });
  if (closedFor.key !== key || closedFor.isPhone !== isPhone) {
    setClosedFor({ key, isPhone });
    setDrawerOpen(false);
  }

  function setOpen(open: boolean) {
    if (isPhone) return setDrawerOpen(open);
    setFolded(!open);
    saveFolded(!open);
  }

  return { isPhone, isOpen: isPhone ? isDrawerOpen : !isFolded, setOpen };
}

function useEscape(isActive: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!isActive) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Escape closes what is on top first.
      if (document.querySelector('[role="menu"], dialog[open]')) return;
      onEscape();
    };
    // Before the menu or the dialog reacts: afterwards, it would already be gone.
    document.addEventListener("keydown", handleKey, true);
    return () => document.removeEventListener("keydown", handleKey, true);
  });
}

/** The same width as in Shell.css. */
const PHONE = "(max-width: 759.98px)";

function useIsPhone(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(PHONE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PHONE).matches,
  );
}

const FOLDED_KEY = "easylearn:sidebar-folded";

// A browser can refuse the storage: the bar then opens unfolded each time.
function readFolded(): boolean {
  try {
    return localStorage.getItem(FOLDED_KEY) === "true";
  } catch {
    return false;
  }
}

function saveFolded(isFolded: boolean) {
  try {
    localStorage.setItem(FOLDED_KEY, String(isFolded));
  } catch {
    // Only this preference is lost.
  }
}
