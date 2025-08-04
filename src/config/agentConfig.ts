export const AGENT_CONFIG = {
  model: process.env.MODEL_NAME || 'gpt-4o', // e.g., 'gpt-4o' or 'gemini-2.0-flash'
  temperature: 0.8,
  maxTokens: 4096,
  outputDir: 'story_output',
  modelProvider: process.env.MODEL_PROVIDER || 'openai', // 'openai' or 'gemini'
  openaiApiKey: process.env.OPENAI_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiBaseUrl: process.env.GEMINI_BASE_URL,
};

export function getModelConfig() {
  if (AGENT_CONFIG.modelProvider === 'gemini') {
    return {
      provider: 'gemini',
      baseURL: AGENT_CONFIG.geminiBaseUrl,
      apiKey: AGENT_CONFIG.geminiApiKey,
      model: AGENT_CONFIG.model,
    };
  }
  // Default to OpenAI
  return {
    provider: 'openai',
    apiKey: AGENT_CONFIG.openaiApiKey,
    model: AGENT_CONFIG.model,
  };
}
