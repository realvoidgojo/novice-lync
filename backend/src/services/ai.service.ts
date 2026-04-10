import { GoogleGenAI } from "@google/genai";

// Initialize the Google Gen AI client using the GoogleGenAI class from the unified SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
});

/**
 * Service to generate a 768-dimensional text embedding
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await ai.models.embedContent({
      model: 'text-embedding-004',
      contents: [text],
    });
    
    // The unified SDK returns an array of embeddings
    const values = response.embeddings?.[0]?.values;
    if (!values) {
      throw new Error("Failed to generate embedding array.");
    }
    
    return values;
  } catch (error: any) {
    console.error('Error generating embedding:', error);
    throw new Error(`Failed to generate embedding: ${error.message}`);
  }
}

/**
 * Service to analyze a project description
 */
export async function analyzeProjectIdea(description: string) {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-1.5-pro', // Using a stable reliable model
      contents: [
        {
          role: 'user',
          parts: [{ text: `Analyze the following project description and provide recommendations 
          for a relevant technology stack and the key roles required to build it.
          Return the response in valid JSON format.
          
          Project Description:
          "${description}"` }]
        }
      ],
      config: {
        responseMimeType: 'application/json',
      }
    });

    const textPayload = response.text;
    if (!textPayload) throw new Error("Empty AI response");

    // SDK might return markdown, let's play it safe
    const cleanedJson = textPayload.replace(/```json|```/g, '').trim();
    return JSON.parse(cleanedJson);
  } catch (error: any) {
    console.error('Error analyzing project idea:', error);
    throw new Error(`Failed to analyze project idea: ${error.message}`);
  }
}
