import type { APIRequest, APIResponse } from "@/types";

export async function sendMessageToBackground(
  message: APIRequest
): Promise<APIResponse> {
  console.log("sending message to background:", message);
  const response = await browser.runtime.sendMessage(message);
  console.log("Received response from background:", response);
  return response;
}

export async function translateText(payload: APIRequest): Promise<APIResponse> {
  console.log("Sending request to background:", payload);
  return sendMessageToBackground(payload);
}

// askAI: convenience wrapper to request AI; supports messages array or prompt
export async function askAI(
  sessionId: string | undefined,
  payload: { prompt?: string; messages?: any[]; stream?: boolean }
) {
  const msg = {
    type: "ASK_AI",
    payload: {
      sessionId,
      prompt: payload.prompt,
      messages: payload.messages,
      stream: !!payload.stream,
    },
  };
  return browser.runtime.sendMessage(msg);
}

// subscribe to background messages (AI_STREAM / AI_REPLY / AI_ERROR)
export function onBackgroundMessage(cb: (msg: any) => void) {
  const listener = (message: any) => {
    if (!message || !message.type) return;
    if (["AI_STREAM", "AI_REPLY", "AI_ERROR"].includes(message.type)) {
      try {
        cb(message);
      } catch (e) {
        // ignore
      }
    }
  };
  browser.runtime.onMessage.addListener(listener);
  return () => {
    try {
      browser.runtime.onMessage.removeListener(listener);
    } catch (e) {
      // ignore
    }
  };
}
