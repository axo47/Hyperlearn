// Routes du jalon 1. À confirmer avec Goat : les trois GET marqués (*) ne sont pas dans le plan.
import { BASE, request } from "./client";
import { readEvents } from "./stream";

export type Doc = { id: string; name: string };
export type Summary = { sections: { title: string; points: { text: string; quote: string; page: number; document_id: string }[] }[] };
type JobEvent = { status: "running" | "done" | "failed"; progress: number; result_id?: string; error?: string };

export const listDocuments = (subject: string) => request<Doc[]>("GET", `/subjects/${subject}/documents`); // (*)
export function uploadDocument(subject: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return request<{ job_id: string }>("POST", `/subjects/${subject}/documents`, form);
}
export const startSummary = (subject: string, documents: string[]) =>
  request<{ job_id: string }>("POST", `/subjects/${subject}/summaries`, { documents });
export const getSummary = (id: string) => request<Summary>("GET", `/summaries/${id}`); // (*)

export async function getFile(id: string) { // (*)
  const r = await fetch(`${BASE}/documents/${id}/file`, { credentials: "include" });
  if (!r.ok) throw new Error(`Erreur ${r.status}`);
  return r.blob();
}

export async function followJob(id: string, onProgress: (p: number) => void) {
  const r = await fetch(`${BASE}/jobs/${id}/events`, { credentials: "include" });
  if (!r.ok || !r.body) throw new Error(`Erreur ${r.status}`);
  let last = null as JobEvent | null;
  await readEvents<JobEvent>(r.body, (e) => { last = e; onProgress(e.progress); });
  if (last?.status !== "done") throw new Error(last?.error ?? "La connexion a été coupée.");
  return last.result_id!;
}
