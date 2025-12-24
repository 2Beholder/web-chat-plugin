import { browser } from "wxt/browser";
import { storage } from "wxt/utils/storage";
import type { ModelConfig } from "@/types";
import { convManager } from "./background/convManager";

// 定义后台 Service Worker 逻辑
export default defineBackground(() => {
  // forward convManager stream events to content scripts
  convManager.onStream((sessionId, ev) => {
    if (ev.type === "chunk") {
      browser.runtime.sendMessage({
        type: "AI_STREAM",
        payload: { sessionId, chunk: ev.chunk },
      });
    } else if (ev.type === "done") {
      browser.runtime.sendMessage({
        type: "AI_REPLY",
        payload: { sessionId, result: ev.result },
      });
    } else if (ev.type === "error") {
      browser.runtime.sendMessage({
        type: "AI_ERROR",
        payload: { sessionId, error: ev.error },
      });
    }
  });

  // 监听来自 popup 或 contentScript 的消息
  browser.runtime.onMessage.addListener(async (message, sender) => {
    console.log("[background] message received:", message);

    const { type, payload } = message;

    switch (type) {
      case "GET_SETTINGS":
        {
          const stored = await storage.getItem("local:settings");
          browser.runtime.sendMessage({
            type: "REPLY_SETTINGS",
            payload: stored || {},
          });
        }
        break;

      case "SET_SETTINGS":
        {
          const { model, apiKey, url } = payload || {};
          await storage.setItem("local:settings", { model, apiKey, url });
          browser.runtime.sendMessage({
            type: "REPLY_SETTINGS_SAVED",
          });
        }
        break;

      case "ASK_AI":
        {
          // payload may contain: { prompt } or { messages }
          const { prompt, sessionId, messages, stream } = payload || {};

          // normalize messages
          const msgs =
            messages && messages.length
              ? messages
              : prompt
              ? [{ role: "user", content: prompt }]
              : [];

          try {
            // invoke convManager; convManager will emit stream events which we forward below
            convManager.sendUserMessage(sessionId, msgs, { stream: !!stream });
          } catch (err: any) {
            browser.runtime.sendMessage({
              type: "AI_REPLY",
              payload: { sessionId, error: err?.toString?.() ?? String(err) },
            });
          }
        }
        break;

      default:
        break;
    }

    return true;
  });
});
