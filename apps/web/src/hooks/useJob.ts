import { useState } from "react";
import { followJob } from "../api/documents";

export function useJob() {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function run(start: () => Promise<{ job_id: string }>, done: (result: string) => unknown) {
    setError("");
    setProgress(0);
    try {
      const { job_id } = await start();
      await done(await followJob(job_id, setProgress));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue.");
    }
    setProgress(null);
  }

  return { progress, error, run, busy: progress !== null };
}
