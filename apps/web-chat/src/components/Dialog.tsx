import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useText } from "../text/useText";
import "./Dialog.css";

const NAME_LENGTH = 80;

type DialogProps = {
  title: string;
  /** The id of the text that explains the dialog. */
  describedBy?: string;
  /** While true, the dialog cannot be closed. */
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
};

function Dialog({ title, describedBy, busy = false, onClose, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const titleId = useId();

  // A layout effect, because `close` gives the focus back only while the dialog is in the page.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  // The focused button is now disabled. Without a focus, Escape would not reach `onKeyDown`.
  useEffect(() => {
    if (busy) dialog.current?.focus();
  }, [busy]);

  // In the body, so that the styles of the side bar do not apply to it.
  return createPortal(
    <dialog
      ref={dialog}
      className="Dialog"
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      onCancel={(event) => {
        // The parent decides, by no longer rendering the dialog.
        event.preventDefault();
        if (!busy) onClose();
      }}
      onKeyDown={(event) => {
        // Chrome closes on a second Escape, even when `cancel` was refused.
        if (busy && event.key === "Escape") event.preventDefault();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Selecting text and letting go outside is not a click on the backdrop.
        const outside = event.target === event.currentTarget && pressedOutside.current;
        // Nor is the second click of a double click, whose first one opened the dialog.
        if (outside && event.detail <= 1 && !busy) onClose();
      }}
    >
      <div className="Dialog-content">
        <h2 id={titleId} className="Dialog-title">
          {title}
        </h2>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}

/* Both dialogs are shown for as long as they are rendered. `onClose`: "Cancel", Escape or the backdrop. */

type NameDialogProps = {
  title: string;
  label: string;
  initialName?: string;
  /** Receives a name without spaces around it, never empty. The parent then closes the dialog. */
  onSave: (name: string) => void;
  onClose: () => void;
};

export function NameDialog({ title, label, initialName = "", onSave, onClose }: NameDialogProps) {
  const text = useText();
  const [value, setValue] = useState(initialName);
  const input = useRef<HTMLInputElement>(null);
  const name = value.trim();

  useLayoutEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  return (
    <Dialog title={title} onClose={onClose}>
      <form
        className="Dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (name) onSave(name);
        }}
      >
        <label className="field">
          {label}
          {/* No suggestions: they could show the names typed by another student. */}
          <input
            ref={input}
            value={value}
            maxLength={NAME_LENGTH}
            autoComplete="off"
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className="Dialog-actions">
          <button type="button" onClick={onClose}>
            {text.dialog.cancel}
          </button>
          <button type="submit" className="primary" disabled={!name}>
            {text.dialog.save}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

type ConfirmDialogProps = {
  title: string;
  warning: string;
  action: string;
  /** Disables both buttons while the action is under way. */
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  warning,
  action,
  busy = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const text = useText();
  const cancel = useRef<HTMLButtonElement>(null);
  const warningId = useId();

  useLayoutEffect(() => cancel.current?.focus(), []);

  return (
    <Dialog title={title} describedBy={warningId} busy={busy} onClose={onClose}>
      <p id={warningId}>{warning}</p>
      <div className="Dialog-actions">
        <button ref={cancel} type="button" disabled={busy} onClick={onClose}>
          {text.dialog.cancel}
        </button>
        <button type="button" className="danger" disabled={busy} onClick={onConfirm}>
          {action}
        </button>
      </div>
    </Dialog>
  );
}
