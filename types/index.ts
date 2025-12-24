export type ResultType = "translate" | "explain";

export interface AIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// API 请求相关类型
export interface APIRequest {
  type: "testAPI" | ResultType;
  config: {
    url: string;
    apiKey: string;
    model: string;
  };
  text?: string;
}

export interface APIResponse {
  success?: boolean;
  data?: AIResponse;
}

export interface ModelConfig {
  model?: string;
  apiKey?: string;
  url?: string;
}

// ASK_AI / streaming IPC types
export type SessionId = string;

export interface AskAIRequest {
  sessionId?: SessionId;
  prompt?: string;
  messages?: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  stream?: boolean;
}

export interface AIStreamPayload {
  sessionId: SessionId;
  chunk: string;
}

export interface AIReplyPayload {
  sessionId: SessionId;
  result?: any;
  error?: string;
}
