import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import "../test/dialog";
import { ConfirmDialog, NameDialog } from "./Dialog";

test("a name of only spaces cannot be saved, and Enter saves the others", async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(
    <NameDialog title="Rename" label="Name" initialName="Maths" onSave={onSave} onClose={vi.fn()} />,
  );

  // The old name is selected, so typing replaces it.
  await user.keyboard("   {Enter}");
  expect(onSave).not.toHaveBeenCalled();

  await user.keyboard("Chimie {Enter}");
  expect(onSave).toHaveBeenCalledExactlyOnceWith("Chimie");
});

test("a confirmation starts on Cancel", () => {
  render(
    <ConfirmDialog
      title="Delete?"
      warning="This can’t be undone."
      action="Delete"
      onConfirm={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
});
