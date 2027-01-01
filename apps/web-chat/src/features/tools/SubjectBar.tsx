import { Code2, ListChecks, MessageCircle, Presentation } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useText } from "../../text/useText";
import "./SubjectBar.css";

export function SubjectBar({ subjectId }: { subjectId: string }) {
  const text = useText();
  const { pathname } = useLocation();
  const tabs = [
    { path: "/", label: text.study.chat, Icon: MessageCircle },
    { path: "/quiz", label: text.study.quiz, Icon: ListChecks },
    { path: "/tableau", label: text.study.board, Icon: Presentation },
    { path: "/code", label: text.study.code, Icon: Code2 },
  ];
  return (
    <nav className="SubjectBar" aria-label={text.study.tools}>
      <div className="SubjectBar-tabs">
        {tabs.map(({ path, label, Icon }) => (
          <Link
            key={path}
            to={`${path}?subject=${subjectId}`}
            aria-current={pathname === path || (path === "/" && pathname.startsWith("/c/")) ? "page" : undefined}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
