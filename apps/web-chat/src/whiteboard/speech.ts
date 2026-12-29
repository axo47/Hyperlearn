export function createSpeaker(locale: string) {
  let voiceEnabled = false;
  return {
    setVoice: (enabled: boolean) => {
      voiceEnabled = enabled;
    },
    stop: () => window.speechSynthesis?.cancel(),
    say: ({ say: sentence }: { say: string }) =>
      new Promise<void>((resolve) => {
        // Without the voice, wait about as long as it takes to read the sentence.
        if (!voiceEnabled) return void setTimeout(resolve, sentence.length * 60);
        const utterance = new SpeechSynthesisUtterance(sentence);
        utterance.lang = locale;
        utterance.onend = utterance.onerror = () => resolve();
        speechSynthesis.speak(utterance);
      }),
  };
}
