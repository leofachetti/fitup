export type Recognition = {
  lang: string;
  interimResults: boolean;
  start(): void;
  abort(): void;
  stop?(): void;
  onresult: (event: {
    results: ArrayLike<{
      0: { transcript: string; confidence?: number };
      isFinal: boolean;
    }>;
  }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
};
type Engine = new () => Recognition;
const speech = window as Window & {
  SpeechRecognition?: Engine;
  webkitSpeechRecognition?: Engine;
};
export const EngineClass = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
