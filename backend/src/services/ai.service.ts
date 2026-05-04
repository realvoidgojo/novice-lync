const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

/**
 * Core helper: call Gemini with a prompt string
 */
async function callGemini(prompt: string, systemPrompt?: string): Promise<string> {
  const url = `${GEMINI_BASE_URL}?key=${GEMINI_API_KEY}`;
  
  const payload: any = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1024,
    }
  };

  if (systemPrompt) {
    payload.systemInstruction = {
      parts: [{ text: systemPrompt }]
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${errorText}`);
  }

  const data = await response.json() as any;
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini');
  return text.trim();
}

/**
 * Service to generate a weekly summary from commit messages
 */
export async function generateWeeklySummary(commits: any[]): Promise<string> {
  try {
    const commitMessages = commits.map(c => `- ${c.message}`).join('\n');

    console.log(`[AI] Generating weekly summary for ${commits.length} commits via Gemini...`);

    const summary = await callGemini(
      `Here are the Git commit messages from this week:\n\n${commitMessages}`,
      `You are a technical team mentor. Summarize the provided Git commit messages into a crisp, clear, and professional progress report of 3-5 bullet points. Focus only on the most significant technical achievements and features. Be direct and concise. Do not use filler introductory phrases.`
    );

    console.log('[AI] Weekly summary generated successfully.');
    return summary;
  } catch (error: any) {
    console.error('[AI] Error generating weekly summary:', {
      message: error.message,
    });
    return `The team completed ${commits.length} commits this week, focusing on ongoing development and fixes. (Auto-generated fallback due to AI service unavailability).`;
  }
}

/**
 * Service to analyze a project description
 */
export async function analyzeProjectIdea(description: string): Promise<any> {
  try {
    const text = await callGemini(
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
 * Stub: embedding generation
 */
export async function generateEmbedding(_text: string): Promise<number[]> {
  console.warn('[AI] generateEmbedding: Embeddings not fully implemented. Returning empty array.');
  return [];
}
