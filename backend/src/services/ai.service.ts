const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';
const AI_MODEL = 'nvidia/nemotron-3-super-120b-a12b:free';

/**
 * Core helper: call OpenRouter with a prompt string
 */
async function callOpenRouter(prompt: string, systemPrompt?: string): Promise<string> {
  const messages: { role: string; content: string }[] = [];

  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: prompt });

  const response = await fetch(OPENROUTER_BASE_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://novice-lync.app',
      'X-Title': 'Novice Lync',
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages,
      max_tokens: 512,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
  }

  const data = await response.json() as any;
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from OpenRouter');
  return text.trim();
}

/**
 * Service to generate a weekly summary from commit messages
 */
export async function generateWeeklySummary(commits: any[]): Promise<string> {
  try {
    const commitMessages = commits.map(c => `- ${c.message}`).join('\n');

    console.log(`[AI] Generating weekly summary for ${commits.length} commits via OpenRouter...`);

    const summary = await callOpenRouter(
      `Here are the Git commit messages from this week:\n\n${commitMessages}`,
      `You are a technical team mentor. Summarize the provided Git commit messages into a concise 2-3 sentence progress report. Focus on what was built, fixed, or improved. Be direct and avoid filler phrases.`
    );

    console.log('[AI] Weekly summary generated successfully.');
    return summary;
  } catch (error: any) {
    console.error('[AI] Error generating weekly summary:', {
      message: error.message,
    });
    return 'Summary generation failed. Review commits manually.';
  }
}

/**
 * Service to analyze a project description
 */
export async function analyzeProjectIdea(description: string): Promise<any> {
  try {
    const text = await callOpenRouter(
      `Analyze the following project description and provide recommendations for a relevant technology stack and the key roles required to build it. Return ONLY valid JSON — no markdown, no explanation.\n\nProject Description:\n"${description}"`,
    );

    const cleanedJson = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanedJson);
  } catch (error: any) {
    console.error('[AI] Error analyzing project idea:', error.message);
    throw new Error(`Failed to analyze project idea: ${error.message}`);
  }
}

/**
 * Stub: embedding generation (not supported by OpenRouter — returns empty)
 * Replace with a dedicated embedding model if needed.
 */
export async function generateEmbedding(_text: string): Promise<number[]> {
  console.warn('[AI] generateEmbedding: OpenRouter does not support embeddings. Returning empty array.');
  return [];
}
