// Faux documents, gardés en mémoire : ils disparaissent au rechargement.
import { http, HttpResponse } from "msw";

const files = new Map<string, { subject: string; file: File }>();
const jobs = new Map<string, string>();
const newJob = (result: string) => {
  const job_id = crypto.randomUUID();
  jobs.set(job_id, result);
  return HttpResponse.json({ job_id });
};
const forbidden = (r: Request) => r.headers.get("X-CSRF-Token") !== "jeton-de-demo";

export const documentHandlers = [
  http.get("*/api/v1/subjects/:subject/documents", ({ params }) =>
    HttpResponse.json([...files].filter(([, d]) => d.subject === params.subject)
      .map(([id, d]) => ({ id, name: d.file.name })))),
  http.post("*/api/v1/subjects/:subject/documents", async ({ request, params }) => {
    if (forbidden(request)) return new HttpResponse(null, { status: 403 });
    const file = (await request.formData()).get("file") as File;
    const id = crypto.randomUUID();
    files.set(id, { subject: String(params.subject), file });
    return newJob(id);
  }),
  http.post("*/api/v1/subjects/:subject/summaries", async ({ request }) => {
    if (forbidden(request)) return new HttpResponse(null, { status: 403 });
    const { documents } = (await request.json()) as { documents: string[] };
    return newJob(documents.join(","));
  }),
  http.get("*/api/v1/jobs/:id/events", ({ params }) => {
    const result = jobs.get(String(params.id));
    const stream = new ReadableStream({
      async start(c) {
        for (const progress of [25, 50, 75, 100]) {
          await new Promise((r) => setTimeout(r, 250));
          const event = { progress, status: progress === 100 ? "done" : "running", result_id: result };
          c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));
        }
        c.close();
      },
    });
    return new HttpResponse(stream, { headers: { "Content-Type": "text/event-stream" } });
  }),
  http.get("*/api/v1/summaries/:id", ({ params }) =>
    HttpResponse.json({ sections: String(params.id).split(",").map((id) => ({
      title: files.get(id)?.file.name ?? "Document",
      points: [1, 2].map((page) => ({ document_id: id, page, quote: "(citation de démo)",
        text: `(démo) Point inventé qui ouvre la page ${page}.` })),
    })) })),
  http.get("*/api/v1/documents/:id/file", ({ params }) => {
    const doc = files.get(String(params.id));
    return doc ? new HttpResponse(doc.file, { headers: { "Content-Type": "application/pdf" } })
      : new HttpResponse(null, { status: 404 });
  }),
];
