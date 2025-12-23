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