/** The only file that sends requests. */

const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  /** `status` is 0 when no answer came. `code` is a key of `errors` in the texts, or one it does not know. */
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
    this.name = "ApiError";
  }
}

export async function request<Answer>(
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<Answer> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, "unreachable");
  }
  if (!response.ok) throw new ApiError(response.status, await readCode(response));
  if (response.status === 204) return undefined as Answer;
  try {
    // Its type comes from the API's own description, and the two are deployed together.
    return (await response.json()) as Answer;
  } catch {
    // The answer started, then stopped.
    throw new ApiError(0, "unreachable");
  }
}

async function readCode(response: Response): Promise<string> {
  // A proxy in between can answer with a page.
  const answer: unknown = await response.json().catch(() => null);
  if (typeof answer !== "object" || answer === null || !("detail" in answer)) return "unknown";
  if (typeof answer.detail === "string") return answer.detail;
  return Array.isArray(answer.detail) ? `invalid_${readField(answer.detail)}` : "unknown";
}

/** The first field that the API refuses. `loc` is the path to it, such as `["body", "email"]`. */
function readField([problem]: { loc?: unknown[] }[]): unknown {
  return problem?.loc?.at(-1);
}

/** The code of whatever a request raised, for `ErrorMessage`. */
export function codeOf(error: unknown): string {
  return error instanceof ApiError ? error.code : "unknown";
}

/** Whether the API may have done what was asked: no answer came, or a proxy answered in its place. */
export function isAnswerLost(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return error.status === 0 || (error.status >= 500 && error.code === "unknown");
}
