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

  expect(askTutor).toHaveBeenCalledExactlyOnceWith("C’est quoi une dérivée ?", expect.any(Function));
  expect(result.current.kept.conversations[0]?.messages).toMatchObject([
    { author: "student", text: "C’est quoi une dérivée ?" },
    { author: "tutor", text: "Une pente." },
  ]);
});

test("a cut answer can be asked again, without repeating the question", async () => {
  vi.mocked(askTutor).mockRejectedValueOnce(new Error("cut")).mockResolvedValue("Une pente.");
  const { result } = renderHook(() => {
    const kept = useConversations("grace@example.com");
    return { kept, tutor: useTutor(kept) };
  });
  let id = "";
  await act(async () => {
    const conversation = result.current.kept.addConversation("Dérivée", null);
    id = conversation.id;
    await result.current.tutor.ask(conversation, "Dérivée ?");
  });
  await act(async () => result.current.tutor.retryOf(id)?.());

  expect(result.current.kept.conversations[0]?.messages).toMatchObject([
    { author: "student" },
    { author: "tutor", text: "Une pente." },
  ]);
  expect(result.current.tutor.retryOf(id)).toBeUndefined();
});
