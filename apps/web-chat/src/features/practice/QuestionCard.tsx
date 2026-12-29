import { type FormEvent, useState } from "react";
import { useText } from "../../text/useText";
import { isCorrect, type Question } from "./questions";

type Props = {
  question: Question;
  /** False during an exam: no hints and no correction. */
  helps: boolean;
  onNext: (correct: boolean) => void;
};

export function QuestionCard({ question, helps, onNext }: Props) {
  const text = useText();
  const [answer, setAnswer] = useState("");
  const [hints, setHints] = useState(0);
  const [checked, setChecked] = useState(false);
  const correct = isCorrect(question, answer);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!answer.trim()) return;
    if (helps && !checked) setChecked(true);
    else onNext(correct);
  }

  return (
    <form className="QuestionCard" onSubmit={submit}>
      <fieldset disabled={checked}>
        <legend>{question.prompt}</legend>
        {question.choices ? (
          question.choices.map((choice, index) => (
            <label key={choice} className={`Choice${
              !checked ? "" : choice === question.answer ? " is-right" : choice === answer ? " is-wrong" : ""}`}>
              <input type="radio" name={question.id} checked={answer === choice}
                onChange={() => setAnswer(choice)} />
              <span className="Choice-letter" aria-hidden="true">{"ABCDEF"[index]}</span>
              {choice}
            </label>
          ))
        ) : (
          <input aria-label={text.quiz.yourAnswer} value={answer} onChange={(event) => setAnswer(event.target.value)} />
        )}
      </fieldset>
      {question.hints.slice(0, hints).map((hint) => <p key={hint}>{text.quiz.hintLine(hint)}</p>)}
      {checked && (
        <p role="status">
          <strong>{correct ? text.quiz.right : text.quiz.answerIs(question.answer)}</strong>{" "}
          {question.explanation} ({text.quiz.page(question.page)})
        </p>
      )}
      {helps && !checked && hints < question.hints.length && (
        <button type="button" onClick={() => setHints(hints + 1)}>{text.quiz.hint}</button>
      )}
      <button className="primary" disabled={!answer.trim()}>
        {helps && !checked ? text.quiz.check : text.quiz.next}
      </button>
    </form>
  );
}
