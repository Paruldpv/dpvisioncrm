import { GoogleGenAI } from "@google/genai";

export const getEmployeeInsights = async (tasks: unknown[], attendance: unknown[]): Promise<string> => {
  const apiKey = (import.meta as unknown as { env: Record<string, string> }).env?.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    return "Keep up the great work! Your consistency in task completion is driving team success.";
  }
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Based on the following employee data, provide a short, motivating 2-sentence performance insight.
Tasks: ${JSON.stringify(tasks)}
Attendance summary: ${JSON.stringify(attendance)}
Focus on productivity and potential areas for improvement.`;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-04-17",
      contents: prompt,
    });
    return response.text ?? "Keep up the great work!";
  } catch {
    return "Keep up the great work! Your consistency in task completion is driving team success.";
  }
};

export function getDealInsight(deal: { title?: string }): string {
  return `Insight for deal: ${deal?.title || "Unknown"}`;
}
