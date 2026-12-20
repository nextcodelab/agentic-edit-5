import { Button, TextArea } from '../../components/ui';
import { useState } from "react";
import type { Action, Project, ToolsConfig } from "../../shared/types";
import { ActionIcon } from "../../components/ActionIcon";
export function AssistantPanel({
  project,
  tools,
  selected,
  frame,
  skillIds,
  onApply,
  onClose,
  onLog,
  t,
}: {
  project: Project;
  tools: ToolsConfig | null;
  selected: string | null;
  frame: number;
  skillIds: string[];
  onApply: (a: Action) => void;
  onClose: () => void;
  onLog: (s: string) => void;
  t: (s: string) => string;
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; text: string; action?: Action }[]
  >([]);
  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    onLog(
      "assistant · " + (text.startsWith("/") ? text.split(" ")[0] : "request"),
    );
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    try {
      let response: { message: string; action?: Action };
      if (text === "/help")
        response = {
          message: t(
            "Commands: /status, /split, /mute. Select a clip and position the playhead first.",
          ),
        };
      else if (text === "/status")
        response = {
          message:
            project.name +
            " · " +
            project.clips.length +
            " " +
            t("Clips") +
            " · " +
            frame +
            " f",
        };
      else if (text === "/mute" && selected)
        response = {
          message: t("Toggle clip audio"),
          action: { type: "mute", clipId: selected },
        };
      else if (text === "/split" && selected) {
        let start = 0;
        for (const c of project.clips) {
          if (c.id === selected) break;
          start += c.frames;
        }
        response = {
          message: t("Split at playhead"),
          action: { type: "split", clipId: selected, offset: frame - start },
        };
      } else if (text.startsWith("/"))
        response = { message: t("Unknown command or no clip selected.") };
      else if (!tools?.llama || !tools?.model)
        response = {
          message: t(
            "Configure a local model in Tools for AI responses, or use /help.",
          ),
        };
      else {
        setBusy(true);
        response = await window.studio.askAssistant(project, text, skillIds);
      }
      setMessages((m) => [
        ...m,
        { role: "assistant", text: response.message, action: response.action },
      ]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: String(e) }]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <aside className="assistant-panel">
      <header>
        <div>
          <small>{t("LOCAL STUDIO")}</small>
          <h2>{t("Assistant")}</h2>
        </div>
        <Button aria-label={t("Close")} title={t("Close")} onClick={onClose}>
          <ActionIcon action="Close"/>
        </Button>
      </header>
      <div className="messages">
        {!messages.length && (
          <p>
            {t(
              "Configure a local model in Tools for AI responses, or use /help.",
            )}
          </p>
        )}
        {messages.map((m, i) => (
          <div className={"message " + m.role} key={i}>
            <span>{m.text}</span>
            {m.action && (
              <Button
                title={t("Apply proposal")}
                onClick={() => {
                  try {
                    onApply(m.action!);
                    setMessages((old) =>
                      old.map((x, j) =>
                        j === i ? { ...x, action: undefined } : x,
                      ),
                    );
                  } catch (e) {
                    setMessages((old) => [
                      ...old,
                      { role: "assistant", text: String(e) },
                    ]);
                  }
                }}
              >
                <ActionIcon action="Apply proposal"/>{t("Apply proposal")}
              </Button>
            )}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <TextArea
          aria-label={t("Message")}
          placeholder={t("Message")}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <Button title={t(busy ? "Working…" : "Send")} className="primary" disabled={busy || !input.trim()}>
          <ActionIcon action={busy ? "Working…" : "Send"}/>{t(busy ? "Working…" : "Send")}
        </Button>
      </form>
    </aside>
  );
}
