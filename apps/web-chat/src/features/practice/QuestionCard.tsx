import { type FormEvent, useState } from "react";
import { isCorrect, type Question } from "./questions";

type Props = {
  question: Question;
  /** Faux en examen : ni indices ni correction. */
  helps: boolean;
  onNext: (correct: boolean) => void;
};

export function QuestionCard({ question, helps, onNext }: Props) {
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
          question.choices.map((choice, i) => (
            <label key={choice} className={`Choice${
              !checked ? "" : choice === question.answer ? " is-right" : choice === answer ? " is-wrong" : ""}`}>
              <input type="radio" name={question.id} checked={answer === choice}
                onChange={() => setAnswer(choice)} />
              <span className="Choice-letter" aria-hidden="true">{"ABCDEF"[i]}</span>
              {choice}
            </label>
          ))
        ) : (
          <input aria-label="Ta réponse" value={answer} onChange={(e) => setAnswer(e.target.value)} />
        )}
      </fieldset>
      {question.hints.slice(0, hints).map((hint) => <p key={hint}>Indice : {hint}</p>)}
      {checked && (
        <p role="status">
          <strong>{correct ? "Bonne réponse." : `La réponse est : ${question.answer}.`}</strong>{" "}
          {question.explanation} (page {question.page})
        </p>
      )}
      {helps && !checked && hints < question.hints.length && (
        <button type="button" onClick={() => setHints(hints + 1)}>Indice</button>
      )}
      <button className="primary" disabled={!answer.trim()}>
        {helps && !checked ? "Vérifier" : "Suivant"}
      </button>
    </form>
  );
}
