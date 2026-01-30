// MiniMax API Configuration
// NOTE: For demo/personal use only. In production, use a backend proxy.
export const MINIMAX_API_KEY = 'YOUR_MINIMAX_API_KEY_HERE'
export const MINIMAX_API_URL = 'https://api.minimax.chat/v1/text/chatcompletion_v2'
export const MINIMAX_MODEL = 'abab6.5s-chat'

// Product Description for EmbedForge
export const EMBEDFORGE_DESCRIPTION = `EmbedForge is an open-source embedding orchestration library for AI/ML engineers. 
It simplifies working with multiple embedding providers (OpenAI, Cohere, local models) through a unified API. 
Key features: automatic model selection, caching, batching, and fallback handling. 
Built for production use with TypeScript support.`

// Tone guidelines for AI-generated messages
export const TONE = {
  system: `You are a real technical founder doing Twitter outreach.
Rules: sound human, short, no marketing buzzwords, no corporate tone, no emoji spam, technical but friendly.
Always return JSON only.`,
  persona: 'Technical founder of EmbedForge, an open-source embedding library',
  style: 'Casual, helpful, developer-to-developer tone. Like texting a colleague.',
} as const
