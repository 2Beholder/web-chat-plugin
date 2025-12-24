import { storage } from "wxt/utils/storage";
import { browser } from "wxt/browser";
import type { ModelConfig } from "@/types";

type Role = "system" | "user" | "assistant";
type Message = { role: Role; content: string };

type StreamEvent =
  | { type: "chunk"; chunk: string }
  | { type: "done"; result?: any }
  | { type: "error"; error: string };

export class ConversationManager {
  private sessions = new Map<
    string,
    { controller?: AbortController; messages: Message[] }
  >();
  private listeners: Array<(sessionId: string, ev: StreamEvent) => void> = [];

  onStream(cb: (sessionId: string, ev: StreamEvent) => void) {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((x) => x !== cb);
    };
  }

  private emit(sessionId: string, ev: StreamEvent) {
    for (const l of this.listeners) {
      try {
        l(sessionId, ev);
      } catch (e) {
        // ignore listener errors
      }
    }
  }

  stop(sessionId: string) {
    const s = this.sessions.get(sessionId);
    if (s && s.controller) {
      s.controller.abort();
      s.controller = undefined;
    }
  }

  async sendUserMessage(
    sessionId: string | undefined,
    messages: Message[] | undefined,
    opts?: { stream?: boolean }
  ) {
    const sid =
      sessionId || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const msgs = messages && messages.length ? messages : [];

    // save session
    this.sessions.set(sid, { messages: msgs.slice() });

    // load config
    const cfg: ModelConfig | null = await storage.getItem("local:settings");
    const modelName = cfg?.model;
    const apiUrl = cfg?.url;
    const apiKey = cfg?.apiKey;

    if (!modelName || !apiUrl || !apiKey) {
      this.emit(sid, { type: "error", error: "模型未配置完整" });
      return sid;
    }

    const controller = new AbortController();
    const signal = controller.signal;
    const sessionRec = this.sessions.get(sid);
    if (sessionRec) sessionRec.controller = controller;

    // build body; prefer messages, otherwise send joined prompt
    const body: any = {
      model: modelName,
      messages: msgs,
      stream: !!opts?.stream,
    };

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal,
      });

      // if not streaming or response has no body stream, treat as whole reply
      if (!opts?.stream || !res.body) {
        const data = await res.json();
        this.emit(sid, { type: "done", result: data });
        return sid;
      }

      // streaming response: read by chunks and emit
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      while (!done) {
        const r = await reader.read();
        done = !!r.done;
        if (r.value && r.value.length) {
          const chunk = decoder.decode(r.value, { stream: true });
          this.emit(sid, { type: "chunk", chunk });
        }
      }

      // after stream ends, try to parse final json if any
      try {
        const text = ""; // nothing to parse here reliably
        this.emit(sid, { type: "done", result: text });
      } catch (e: any) {
        this.emit(sid, { type: "done" });
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        this.emit(sid, { type: "error", error: "aborted" });
      } else {
        this.emit(sid, {
          type: "error",
          error: err?.toString?.() ?? String(err),
        });
      }
    }

    return sid;
  }
}

export const convManager = new ConversationManager();
