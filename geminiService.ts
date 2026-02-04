
import { GoogleGenAI, Type, Modality } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

/**
 * Robust fetch with exponential backoff to handle 429 (Rate Limit) errors.
 */
const fetchWithRetry = async (fn: () => Promise<any>, retries = 3, backoff = 2000) => {
  if (!navigator.onLine) throw new Error("OFFLINE_ERROR");
  try {
    return await fn();
  } catch (error: any) {
    const errorMsg = error?.message || "";
    // Handle 429 Resource Exhausted specifically
    if ((errorMsg.includes("429") || errorMsg.includes("RESOURCE_EXHAUSTED") || errorMsg.includes("quota")) && retries > 0) {
      console.warn(`Rate limit reached. Retrying in ${backoff}ms... (${retries} retries left)`);
      await delay(backoff);
      return fetchWithRetry(fn, retries - 1, backoff * 2);
    }
    throw error;
  }
};

export const playPcmAudio = async (base64Data: string) => {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  if (audioContext.state === 'suspended') await audioContext.resume();
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  const dataInt16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(dataInt16.length);
  for (let i = 0; i < dataInt16.length; i++) float32[i] = dataInt16[i] / 32768.0;
  const buffer = audioContext.createBuffer(1, float32.length, 24000);
  buffer.getChannelData(0).set(float32);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.start();
  return source;
};

export const fetchBibleChapter = async (book: string, chapter: number, lang: string) => {
  const cacheKey = `bible_v9_${book}_${chapter}_${lang}`;
  const cached = localStorage.getItem(cacheKey);
  if (cached) return cached;

  try {
    return await fetchWithRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `En tant qu'expert biblique, donne-moi le texte intégral de la Bible pour ${book} chapitre ${chapter} en langue ${lang}. 
        Format impératif :
        - Chaque verset sur une nouvelle ligne.
        - Chaque ligne commence par son numéro (ex: 1. Au commencement...).
        - Pas de blabla, juste le texte sacré.`,
        config: { temperature: 0.1 }
      });
      const text = response.text || "";
      if (text.length > 20) {
        localStorage.setItem(cacheKey, text);
        return text;
      }
      throw new Error("Invalid response length");
    });
  } catch (e) {
    console.error("Bible Fetch Error:", e);
    return "Erreur de chargement. Le quota API est peut-être dépassé. Réessayez dans quelques minutes.";
  }
};

export const fetchCharacterList = async (query: string, lang: string) => {
  const cacheKey = `chars_v9_${query.substring(0, 15)}_${lang}`;
  const cached = localStorage.getItem(cacheKey);
  if (cached) return JSON.parse(cached);

  try {
    return await fetchWithRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Liste 15 personnages bibliques pour: "${query}". Format JSON strict. Langue: ${lang}.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                role: { type: Type.STRING },
                description: { type: Type.STRING },
                references: { type: Type.STRING },
                category: { type: Type.STRING }
              },
              required: ["name", "role", "description", "references", "category"]
            }
          }
        }
      });
      const data = JSON.parse(response.text || "[]");
      localStorage.setItem(cacheKey, JSON.stringify(data));
      return data;
    });
  } catch (e) { 
    console.error("Characters Fetch Error:", e);
    return []; 
  }
};

export const generateBibleAudio = async (text: string) => {
  // Check online first
  if (!navigator.onLine) return null;
  
  const cleanText = text.substring(0, 800);
  try {
    return await fetchWithRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: cleanText }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
        },
      });
      return response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
    }, 1); // Only 1 retry for audio to not block user
  } catch (e) {
    return null;
  }
};

export const performBibleStudy = async (message: string, lang: string) => {
  try {
    return await fetchWithRetry(async () => {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: message,
        config: { systemInstruction: `Tu es un expert en théologie. Étude biblique profonde en ${lang}.` }
      });
      return response.text || "";
    });
  } catch (e) {
    return "Désolé, j'ai atteint ma limite de réflexion pour le moment. Réessayez plus tard.";
  }
};
