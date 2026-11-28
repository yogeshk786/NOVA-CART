import OpenAI from 'openai';
import env from './env.js';

let client = null;

export function getOpenAIClient() {
  if (!env.openaiApiKey) {
    return null;
  }
  if (!client) {
    client = new OpenAI({
      apiKey: env.openaiApiKey,
      timeout: 15000,
    });
  }
  return client;
}
