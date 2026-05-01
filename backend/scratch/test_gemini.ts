import { GoogleGenAI } from '@google/genai';

async function test() {
  const ai = new GoogleGenAI({ apiKey: 'AIzaSyA_w3sppwaVl5LUj1IQv4piUSMZ6CNrEaw' });
  try {
    const r = await ai.models.generateContent({ 
      model: 'gemini-2.0-flash', 
      contents: 'Say hello in one sentence.' 
    });
    console.log('SUCCESS:', r.text);
  } catch (err: any) {
    console.error('FAILED:', err.message);
    console.error('Status:', err.status);
    console.error('Full error:', JSON.stringify(err, null, 2));
  }
}

test();
