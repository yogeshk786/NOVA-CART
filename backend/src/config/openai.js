import OpenAI from 'openai';
import env from './env.js';

let client = null;

export function getOpenAIClient() {
  if (!env.openaiApiKey) {
    return null;
  }
  if (!client) {
    const options = {
      apiKey: env.openaiApiKey,
      timeout: 15000,
    };

    if (env.aiBaseUrl) {
      options.baseURL = env.aiBaseUrl;
      options.defaultHeaders = {
        'HTTP-Referer': env.clientUrl,
        'X-Title': 'NovaCart AI Store Assistant',
      };
    }

    client = new OpenAI(options);
  }
  return client;
}
