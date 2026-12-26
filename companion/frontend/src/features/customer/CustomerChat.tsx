import { useEffect, useRef, useState } from "react";
import { useMessages, useSendMessage } from "../../api/queries";

type Props = {
  jobId: string;
};

// Same behaviour as DriverChat, but customer messages sit on the right.
// Voice input is left out, since the brief only asks for it on the driver side.
export function CustomerChat({ jobId }: Props) {
  const messages = useMessages(jobId);
  const sendMessage = useSendMessage(jobId);
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.data]);

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendMessage.mutate(trimmed, {
      onSuccess: () => setText(""),
    });
  }

  return (
    <div className="card flex flex-col gap-3">
      <h3 className="text-lg font-semibold">Chat with driver</h3>

      <div ref={listRef} className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {messages.isLoading && <p className="text-muted">Loading messages...</p>}
        {messages.isError && <p className="text-risk">Could not load messages.</p>}
        {messages.data?.length === 0 && <p className="text-muted">No messages yet.</p>}

        {messages.data?.map((message) => {
          const fromCustomer = message.sender === "customer";
          return (
            <div
              key={message.id}
              className={`flex ${fromCustomer ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-lg border px-3 py-2 text-sm ${
                  fromCustomer ? "border-safe" : "border-border"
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
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSend();
            }
          }}
          maxLength={500}
          placeholder="Type a message"
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-text"
        />
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSend}
          disabled={text.trim() === "" || sendMessage.isPending}
        >
          Send
        </button>
      </div>

      {sendMessage.isError && <p className="text-risk">{sendMessage.error.message}</p>}
    </div>
  );
}

