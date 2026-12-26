import { useEffect, useMemo, useRef, useState } from "react";
import { useMessages, useSendMessage } from "../../api/queries";

type Props = {
  jobId: string;
};

// Minimal typing for the Web Speech API, which is not in the default TypeScript DOM lib.
type SpeechResultEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function DriverChat({ jobId }: Props) {
  const messages = useMessages(jobId);
  const sendMessage = useSendMessage(jobId);

  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const Ctor = useMemo(getRecognitionCtor, []);

  // Stop any active recognition when the chat unmounts.
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  // Voice input only fills the text box. The driver reviews it before sending.
  const handleMic = () => {
    if (!Ctor) return;

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new Ctor();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendMessage.mutate(trimmed, {
      onSuccess: () => setText(""),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {messages.isLoading && <p className="text-muted">Loading messages...</p>}
        {messages.isError && (
          <p className="text-risk">Could not load messages.</p>
        )}
        {messages.data?.length === 0 && (
          <p className="text-muted">No messages yet.</p>
        )}

        {messages.data?.map((message) => {
          const fromDriver = message.sender === "driver";
          return (
            <div
              key={message.id}
              className={`flex ${fromDriver ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-lg border px-3 py-2 text-sm ${
                  fromDriver ? "border-safe" : "border-border"
                }`}
              >
                <p>{message.text}</p>
                <p className="mt-1 text-xs text-muted">
                  {new Date(message.timestamp).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={500}
          placeholder="Type a message"
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-text"
        />

        {Ctor && (
          <button
            type="button"
            className={`btn ${listening ? "btn-primary" : ""}`}
            onClick={handleMic}
            aria-label={listening ? "Stop voice input" : "Start voice input"}
          >
            {listening ? "Listening..." : "Mic"}
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSend}
          disabled={text.trim() === "" || sendMessage.isPending}
        >
          Send
        </button>
      </div>

      {sendMessage.isError && (
        <p className="text-risk">{sendMessage.error.message}</p>
      )}
    </div>
  );
}


