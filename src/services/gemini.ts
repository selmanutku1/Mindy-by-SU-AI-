import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface DecisionAnalysis {
  title: string;
  summary: string;
  pros: string[];
  cons: string[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  comparison?: {
    optionA: string;
    optionB: string;
    criteria: {
      name: string;
      winner: "A" | "B" | "Tie";
      reason: string;
    }[];
  };
  recommendation: string;
}

export async function analyzeDecision(context: string): Promise<DecisionAnalysis> {
  const model = "gemini-3-flash-preview"; // Fast model for interactive UI

  const prompt = `
    Sen uzman bir karar verme asistanısın. Kullanıcı bir ikilem veya karar verme durumu paylaşacak.
    Senin görevin bu durumu analiz etmek ve yapılandırılmış bir rapor sunmaktır.
    
    Kullanıcının Girdisi: "${context}"
    
    Lütfen yanıtı Türkçe olarak ver.
    Eğer kullanıcı iki seçenek arasında bir karşılaştırma istiyorsa (örneğin "A mı B mi?"), "comparison" alanını doldur.
    Eğer tek bir durumsa (örneğin "İşimi bırakmalı mıyım?"), "comparison" alanını boş bırak veya null yap.
    
    SWOT analizi, kullanıcının durumuna göre (Kişisel SWOT veya Proje SWOT) yapılmalıdır.
  `;

  const response = await ai.models.generateContent({
    model: model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "Analiz için kısa, açıklayıcı bir başlık" },
          summary: { type: Type.STRING, description: "Durumun kısa bir özeti ve anlaşılması" },
          pros: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Avantajlar listesi" },
          cons: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Dezavantajlar listesi" },
          swot: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
              threats: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["strengths", "weaknesses", "opportunities", "threats"],
          },
          comparison: {
            type: Type.OBJECT,
            nullable: true,
            properties: {
              optionA: { type: Type.STRING },
              optionB: { type: Type.STRING },
              criteria: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    winner: { type: Type.STRING, enum: ["A", "B", "Tie"] },
                    reason: { type: Type.STRING },
                  },
                  required: ["name", "winner", "reason"],
                },
              },
            },
            required: ["optionA", "optionB", "criteria"],
          },
          recommendation: { type: Type.STRING, description: "Nihai tavsiye ve sonuç" },
        },
        required: ["title", "summary", "pros", "cons", "swot", "recommendation"],
      },
    },
  });

  if (!response.text) {
    throw new Error("Analiz oluşturulamadı.");
  }

  let jsonStr = response.text;
  // Remove markdown code blocks if present
  if (jsonStr.startsWith("```json")) {
    jsonStr = jsonStr.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (jsonStr.startsWith("```")) {
    jsonStr = jsonStr.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }

  try {
    return JSON.parse(jsonStr) as DecisionAnalysis;
  } catch (e) {
    console.error("JSON Parse Error:", e);
    console.error("Raw Response:", response.text);
    throw new Error("Yapay zeka yanıtı işlenemedi.");
  }
}
