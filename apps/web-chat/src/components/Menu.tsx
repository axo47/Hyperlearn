import type { LucideIcon } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import "./Menu.css";

export type MenuItem = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  /** For an action that can fail, and says so in the menu. */
  keepOpen?: boolean;
};

type Props = {
  /** The name of the button, and of the menu. */
  label: string;
  className: string;
  /** Inside the button. */
  children: ReactNode;
  items: MenuItem[];
  header?: ReactNode;
  footer?: ReactNode;
  /** The menu goes to the other side when there is no room. */
  side?: "above" | "below";
};

const GAP = 4;
const MARGIN = 8;

export function Menu({ label, className, children, items, header, footer, side = "below" }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !button.current || !popup.current) return;
    place(popup.current, button.current, side);
    choices(popup.current)[0]?.focus({ preventScroll: true });
  }, [open, side]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const closeOutside = ({ target }: Event) => {
      if (!(target instanceof Node)) return;
      if (!popup.current?.contains(target) && !button.current?.contains(target)) close();
    };
    // The menu would stay behind when the list moves. Other parts of the page can scroll.
    const closeOnScroll = ({ target }: Event) => {
      if (target instanceof Node && target.contains(button.current)) close();
    };
    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function closeToButton() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }

  function choose(item: MenuItem) {
    // Before the action: a dialog gives the focus back to what had it when it opened.
    if (!item.keepOpen) closeToButton();
    item.onSelect();
  }

  function handleKey(event: KeyboardEvent) {
    // From the button, Tab then goes to what follows it.
    if (event.key === "Tab") return closeToButton();
    if (event.key === "Escape") {
      event.preventDefault();
      return closeToButton();
    }
    const all = popup.current ? choices(popup.current) : [];
    const current = all.findIndex((choice) => choice === document.activeElement);
    const next = {
      ArrowDown: (current + 1) % all.length,
      ArrowUp: (Math.max(current, 0) - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    all[next]?.focus();
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className={className}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {children}
      </button>
      {open &&
        // Outside the list, which would cut it off.
        createPortal(
          <div ref={popup} className="Menu" tabIndex={-1} onKeyDown={handleKey}>
            {header}
            <div role="menu" aria-label={label}>
              {items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  className={item.danger ? "Menu-item Menu-danger" : "Menu-item"}
                  onClick={() => choose(item)}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </div>
            {footer}
          </div>,
          document.body,
        )}
    </>
  );
}

function choices(popup: HTMLElement): HTMLElement[] {
  return [...popup.querySelectorAll<HTMLElement>('[role="menuitem"]')];
}

function place(popup: HTMLElement, button: HTMLElement, side: "above" | "below") {
  const from = button.getBoundingClientRect();
  const { width, height } = popup.getBoundingClientRect();
  const roomBelow = window.innerHeight - from.bottom - GAP - MARGIN;
  const roomAbove = from.top - GAP - MARGIN;
  const above = side === "above" ? roomAbove >= height : roomBelow < height && roomAbove >= height;

  popup.style.left = `${Math.max(MARGIN, Math.min(from.left, window.innerWidth - width - MARGIN))}px`;
  // Held by the edge next to the button, so that a message added later does not cover it.
  if (above) popup.style.bottom = `${window.innerHeight - from.top + GAP}px`;
  else popup.style.top = `${from.bottom + GAP}px`;
}
