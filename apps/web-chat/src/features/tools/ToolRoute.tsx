import type { ReactNode } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import type { Subject } from "../chat/conversations";
import { SubjectBar } from "./SubjectBar";
import "./ToolPage.css";

/** The tools only exist inside a subject. */
export function ToolRoute({ subjects, children }: { subjects: Subject[]; children: ReactNode }) {
  const [search] = useSearchParams();
  const subject = subjects.find((one) => one.id === search.get("subject"));
  if (!subject) return <Navigate to="/" replace />;
  return (
    <main className="ToolPage" key={subject.id}>
      <SubjectBar subjectId={subject.id} />
      {children}
    </main>
  );
}
