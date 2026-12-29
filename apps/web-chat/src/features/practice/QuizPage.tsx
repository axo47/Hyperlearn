import { useState } from "react";
import { useText } from "../../text/useText";
import { QuestionCard } from "./QuestionCard";
import { type Question, sampleQuestions } from "./questions";
import "./practice.css";

type PillsProps = {
  legend: string;
  name: string;
  value: string;
  options: string[][];
  onChange: (value: string) => void;
};

function Pills({ legend, name, value, options, onChange }: PillsProps) {
  return (
    <fieldset className="Pills">
      <legend>{legend}</legend>
      <div>
        {options.map(([id = "", label]) => (
          <label key={id}>
            <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function QuizPage() {
  const text = useText();
  const [level, setLevel] = useState("all");
  const [count, setCount] = useState(3);
  // Ids rather than questions, so that a quiz in progress follows the language of the app.
  const [quizIds, setQuizIds] = useState<string[]>();
  const [results, setResults] = useState<boolean[]>([]);

  const samples = sampleQuestions(text);
  const available = samples.filter((sample) => level === "all" || sample.level === level);
  const quiz = quizIds?.map((id) => samples.find((sample) => sample.id === id)!);
  const question = quiz?.[results.length];
  const missed = quiz?.filter((_, index) => results[index] === false) ?? [];

  function start(questions: Question[]) {
    setQuizIds(questions.map((each) => each.id));
    setResults([]);
  }

  return (
    <div className="ToolPage-content Quiz">
      <h1>{text.study.quiz}</h1>
      {!quiz ? (
        <>
          <Pills legend={text.quiz.difficulty} name="level" value={level} onChange={setLevel}
            options={Object.entries(text.quiz.levels)} />
          <Pills legend={text.quiz.count} name="count"
            value={String(Math.min(count, available.length))} onChange={(value) => setCount(Number(value))}
            options={available.map((_, index) => [String(index + 1), String(index + 1)])} />
          <button className="primary" onClick={() => start(available.slice(0, count))}>{text.quiz.start}</button>
          <p>{text.quiz.sampleNote}</p>
        </>
      ) : question ? (
        <>
          <p className="Quiz-step">{text.quiz.step(results.length + 1, quiz.length)}</p>
          <progress className="Quiz-progress" max={quiz.length} value={results.length} />
          <QuestionCard key={`${text.languageName}-${question.id}`} question={question} helps
            onNext={(correct) => setResults([...results, correct])} />
        </>
      ) : (
        <>
          <p role="status">{text.quiz.score(results.filter(Boolean).length, quiz.length)}</p>
          {missed.length > 0 && (
            <button className="primary" onClick={() => start(missed)}>{text.quiz.retryMissed}</button>
          )}
          <button onClick={() => setQuizIds(undefined)}>{text.quiz.newQuiz}</button>
        </>
      )}
    </div>
  );
}
