import { browser } from "wxt/browser";
import { storage } from "wxt/utils/storage";
import type { ModelConfig } from "@/types";

// 定义后台 Service Worker 逻辑
export default defineBackground(() => {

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
          const { prompt, sessionId } = payload || {};

          // 从配置取出模型参数
          const cfg = await storage.getItem<ModelConfig>("local:settings");
          const modelName = cfg?.model;
          const apiUrl = cfg?.url;
          const apiKey = cfg?.apiKey;

          if (!modelName || !apiUrl || !apiKey) {
            browser.runtime.sendMessage({
              type: "AI_REPLY",
              payload: { error: "模型未配置完整" },
            });
            return;
          }

          try {
            // 调用你自己的后端代理或直接调用模型
            const res = await fetch(apiUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
              },
              body: JSON.stringify({
                model: modelName,
                prompt,
              }),
            });

            const data = await res.json();

            browser.runtime.sendMessage({
              type: "AI_REPLY",
              payload: { sessionId, result: data },
            });
          } catch (err: any) {
            browser.runtime.sendMessage({
              type: "AI_REPLY",
              payload: { sessionId, error: err.toString() },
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
