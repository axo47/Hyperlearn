import { useState } from "react";
import { QuestionCard } from "./QuestionCard";
import { type Question, SAMPLE } from "./questions";
import "../tools/tools.css";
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
  const [level, setLevel] = useState("tous");
  const [count, setCount] = useState(3);
  const [quiz, setQuiz] = useState<Question[]>();
  const [results, setResults] = useState<boolean[]>([]);

  const available = SAMPLE.filter((q) => level === "tous" || q.level === level);
  const question = quiz?.[results.length];
  const missed = quiz?.filter((_, i) => results[i] === false) ?? [];

  function start(questions: Question[]) {
    setQuiz(questions);
    setResults([]);
  }

  return (
    <div className="tool">
      <h1>Quiz</h1>
      {!quiz ? (
        <>
          <Pills legend="Difficulté" name="level" value={level} onChange={setLevel}
            options={[["tous", "Toutes"], ["facile", "Facile"], ["moyen", "Moyen"]]} />
          <Pills legend="Nombre de questions" name="count"
            value={String(Math.min(count, available.length))} onChange={(v) => setCount(Number(v))}
            options={available.map((_, i) => [String(i + 1), String(i + 1)])} />
          <button className="primary" onClick={() => start(available.slice(0, count))}>Commencer</button>
          <p>Questions d’exemple sur la dérivée.</p>
        </>
      ) : question ? (
        <>
          <p className="Quiz-step">Question {results.length + 1} sur {quiz.length}</p>
          <progress className="Quiz-progress" max={quiz.length} value={results.length} />
          <QuestionCard key={question.id} question={question} helps
            onNext={(correct) => setResults([...results, correct])} />
        </>
      ) : (
        <>
          <p role="status">Résultat : {results.filter(Boolean).length} sur {quiz.length}</p>
          {missed.length > 0 && (
            <button className="primary" onClick={() => start(missed)}>Refaire les questions manquées</button>
          )}
          <button onClick={() => setQuiz(undefined)}>Nouveau quiz</button>
        </>
      )}
    </div>
  );
}
