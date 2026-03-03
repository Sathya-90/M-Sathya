import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const getAttendanceInsights = async (attendanceData: any[]) => {
  const prompt = `
    Analyze the following attendance data and provide 3 key insights or trends.
    Data: ${JSON.stringify(attendanceData)}
    
    Format the response as a JSON array of strings.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini Error:", error);
    return ["Unable to generate insights at this time."];
  }
};
