import { act, renderHook } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { askTutor } from "../../api/tutor";
import { useConversations } from "./useConversations";
import { useTutor } from "./useTutor";

vi.mock("../../api/tutor");

test("a question gets its answer, in its conversation", async () => {
  vi.mocked(askTutor).mockResolvedValue("Une pente.");
  const { result } = renderHook(() => {
    const kept = useConversations("ada@example.com");
    return { kept, tutor: useTutor(kept) };
  });

  await act(async () => {
    const conversation = result.current.kept.addConversation("C’est quoi une dérivée ?", null);
    await result.current.tutor.ask(conversation, "C’est quoi une dérivée ?");
  });

  expect(askTutor).toHaveBeenCalledExactlyOnceWith("C’est quoi une dérivée ?");
  expect(result.current.kept.conversations[0]?.messages).toMatchObject([
    { author: "student", text: "C’est quoi une dérivée ?" },
    { author: "tutor", text: "Une pente." },
  ]);
});
