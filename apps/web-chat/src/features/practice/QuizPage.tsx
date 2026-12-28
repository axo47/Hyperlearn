import { useState } from "react";
import { QuestionCard } from "./QuestionCard";
import { type Question, SAMPLE } from "./questions";
import "../tools/tools.css";
import "./practice.css";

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
          <label>Difficulté{" "}
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="tous">Toutes</option>
              <option value="facile">Facile</option>
              <option value="moyen">Moyen</option>
            </select>
          </label>
          <label>Nombre de questions{" "}
            <input type="number" min={1} max={available.length}
              value={Math.min(count, available.length)}
              onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} />
          </label>
          <button className="primary" onClick={() => start(available.slice(0, count))}>Commencer</button>
          <p>Questions d’exemple sur la dérivée.</p>
        </>
      ) : question ? (
        <>
          <p>Question {results.length + 1} sur {quiz.length}</p>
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
