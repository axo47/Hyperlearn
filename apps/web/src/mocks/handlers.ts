// Faux backend. Le mot de passe « mauvais » simule un refus de connexion.
import { http, HttpResponse } from "msw";
import { documentHandlers } from "./documents";

const SESSION = "mock-session";
const TOKEN = "jeton-de-demo";
const empty = (status: number) => new HttpResponse(null, { status });
const badCsrf = (r: Request) => r.headers.get("X-CSRF-Token") !== TOKEN;

function signIn(email: string) {
  localStorage.setItem(SESSION, email);
  return HttpResponse.json({ email });
}

export const handlers = [
  ...documentHandlers,
  http.get("*/api/v1/me", () => {
    document.cookie = `csrftoken=${TOKEN}; path=/; SameSite=Lax`;
    const email = localStorage.getItem(SESSION);
    return email ? HttpResponse.json({ email }) : empty(401);
  }),
  http.post("*/api/v1/auth/:action", async ({ request, params }) => {
    if (badCsrf(request)) return empty(403);
    if (params.action === "logout") {
      localStorage.removeItem(SESSION);
      return empty(204);
    }
    const body = (await request.json()) as { email: string; password: string };
    return body.password === "mauvais" ? empty(401) : signIn(body.email);
  }),
  http.delete("*/api/v1/me", ({ request }) => {
    if (badCsrf(request)) return empty(403);
    localStorage.removeItem(SESSION);
    return empty(204);
  }),
  http.post("*/api/v1/chat", () =>
    HttpResponse.json({ text: "(démo) Qu’est-ce que tu as déjà essayé ?" })),
  http.post("*/api/v1/summarize", () =>
    HttpResponse.json({ text: "(démo) Résumé de la conversation." })),
];
