import { GoogleGenAI } from "@google/genai";
import { WeatherData, GroundingChunk } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getWeather = async (location: string): Promise<{ data: WeatherData; sources: GroundingChunk[] }> => {
  const model = "gemini-2.5-flash";
  
  const prompt = `
    Find the current live weather for ${location}.
    
    I need the response in strict JSON format. Do not include markdown code blocks (like \`\`\`json), just the raw JSON string.
    
    The JSON must match this structure:
    {
      "location": "City, Country",
      "temperature": "X°C",
      "condition": "Short text (e.g., Sunny, Partly Cloudy)",
      "humidity": "X%",
      "wind": "X km/h",
      "description": "A short, witty summary of the weather (max 15 words).",
      "localTime": "HH:mm",
      "localDate": "The formatted date",
      "forecast": [
        { "day": "Day Name", "condition": "Short text", "temp": "High/Low" },
        { "day": "Day Name", "condition": "Short text", "temp": "High/Low" },
        { "day": "Day Name", "condition": "Short text", "temp": "High/Low" }
      ]
    }

    CRITICAL RULE FOR DATES:
    1. Check if the location '${location}' is in an Islamic country (like Iran, Afghanistan, Saudi Arabia, etc.).
    2. IF IT IS AN ISLAMIC COUNTRY: Return the 'localDate' in Solar Hijri (Shamsi) format (e.g., "1403/01/01") or the locally used calendar, written in the local language or English script.
    3. IF IT IS NOT: Return the Gregorian date.
    
    Ensure the 'localTime' corresponds to the actual current time in that city right now.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // We cannot use responseMimeType: 'application/json' with googleSearch, so we parse manually
      },
    });

    const text = response.text || "";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    // Clean up potential markdown from response
    let jsonStr = text.trim();
    if (jsonStr.startsWith("```json")) {
      jsonStr = jsonStr.replace(/^```json/, "").replace(/```$/, "");
    } else if (jsonStr.startsWith("```")) {
        jsonStr = jsonStr.replace(/^```/, "").replace(/```$/, "");
    }

    try {
      const data: WeatherData = JSON.parse(jsonStr);
      return { data, sources: groundingChunks };
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", text);
      throw new Error("Invalid data format from AI");
    }

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};