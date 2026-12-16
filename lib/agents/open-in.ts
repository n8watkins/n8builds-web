/**
 * "Open in ChatGPT" and "Open in Claude" for the Copy menu
 * (components/agents/CopyMenu.tsx): each opens a new chat with a short prompt
 * that names one public address on this site, and nothing else (no page text,
 * no visitor data).
 */

/** The prompt: read a public Markdown address, then do one short thing with it. */
export const askPrompt = (markdownUrl: string, ask: string) => `Read ${markdownUrl} and ${ask}`

export const chatGptUrl = (prompt: string) => `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`

export const claudeUrl = (prompt: string) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`
