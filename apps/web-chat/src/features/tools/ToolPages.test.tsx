import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test } from "vitest";
import { en } from "../../text/en";
import { fr } from "../../text/fr";
import { setLanguage } from "../../text/useText";
import { QuizPage } from "../practice/QuizPage";
import { CodePage } from "./CodePage";
import { LessonPage } from "./LessonPage";

afterEach(() => {
  cleanup();
  setLanguage("en");
  localStorage.clear();
});

test.each([
  ["quiz", QuizPage, en.quiz.start, fr.quiz.start],
  ["whiteboard", LessonPage, en.lesson.intro, fr.lesson.intro],
  ["code", CodePage, en.codeEditor.copy, fr.codeEditor.copy],
])("the %s page follows the chosen language", (_, Page, english, french) => {
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  );
  expect(screen.getByText(english)).toBeTruthy();

  act(() => setLanguage("fr"));

  expect(screen.getByText(french)).toBeTruthy();
});
