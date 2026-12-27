import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getFile, getSummary, listDocuments, startSummary, Summary, uploadDocument } from "../../api/documents";
import { useJob } from "../../hooks/useJob";
import SummaryView from "../summary/SummaryView";

export default function DocumentsPanel({ subjectId }: { subjectId: string }) {
  const client = useQueryClient();
  const docs = useQuery({ queryKey: ["documents", subjectId], queryFn: () => listDocuments(subjectId) });
  const summary = useQuery<Summary | null>({ queryKey: ["summary", subjectId], queryFn: () => null, staleTime: Infinity });
  const [open, setOpen] = useState<{ id: string; page: number }>();
  const [url, setUrl] = useState("");
  const [fileError, setFileError] = useState("");
  const job = useJob();

  const show = (id: string, page: number) => { setFileError(""); setOpen({ id, page }); };

  useEffect(() => {
    if (!open?.id) return;
    let current = "", cancelled = false;
    getFile(open.id).then((blob) => {
      if (cancelled) return;
      current = URL.createObjectURL(blob);
      setUrl(current);
    }).catch(() => setFileError("Impossible d’ouvrir ce document."));
    return () => { cancelled = true; setUrl(""); URL.revokeObjectURL(current); };
  }, [open?.id]);

  return (
    <section className="panel">
      <label className="drop">
        Ajouter un PDF
        <input type="file" accept="application/pdf" hidden disabled={job.busy} onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) job.run(() => uploadDocument(subjectId, file), () => docs.refetch());
        }} />
      </label>
      {job.busy && <progress max={100} value={job.progress ?? 0} />}
      {(job.error || fileError || docs.isError) && <p role="alert">{job.error || fileError || "Liste indisponible."}</p>}
      <div>{docs.data?.map((d) => <button key={d.id} onClick={() => show(d.id, 1)}>{d.name}</button>)}</div>
      {!!docs.data?.length && (
        <button className="primary" disabled={job.busy} onClick={() => job.run(
          () => startSummary(subjectId, docs.data.map((d) => d.id)),
          async (id) => client.setQueryData(["summary", subjectId], await getSummary(id)),
        )}>Résumer les documents</button>
      )}
      {url && <iframe key={`${url}-${open?.page}`} title="PDF" src={`${url}#page=${open?.page}`} style={{ minHeight: 420 }} />}
      {summary.data && <SummaryView summary={summary.data} onOpen={show} />}
    </section>
  );
}
