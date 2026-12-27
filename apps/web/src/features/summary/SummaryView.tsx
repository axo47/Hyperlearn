import type { Summary } from "../../api/documents";

export default function SummaryView({ summary, onOpen }: { summary: Summary; onOpen: (doc: string, page: number) => void }) {
  return (
    <div>
      {summary.sections.map((s) => (
        <section key={s.title}>
          <h3>{s.title}</h3>
          <ul style={{ display: "block" }}>
            {s.points.map((p, i) => (
              <li key={i} style={{ gap: 8, alignItems: "baseline" }}>
                <span title={p.quote} style={{ flex: 1 }}>{p.text}</span>
                <button onClick={() => onOpen(p.document_id, p.page)}>p. {p.page}</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
