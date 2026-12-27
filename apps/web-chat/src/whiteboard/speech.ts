export function createSpeaker() {
  let voice = false;
  return {
    setVoice: (on: boolean) => { voice = on; },
    stop: () => window.speechSynthesis?.cancel(),
    say: ({ say }: { say: string }) => new Promise<void>((resolve) => {
      if (!voice) return void setTimeout(resolve, say.length * 60);
      const u = new SpeechSynthesisUtterance(say);
      u.lang = "fr-CA";
      u.onend = u.onerror = () => resolve();
      speechSynthesis.speak(u);
    }),
  };
}
