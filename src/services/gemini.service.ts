import { Injectable } from '@angular/core';
import { GoogleGenAI, Type } from '@google/genai';
import { NutritionAnalysis } from '../models/nutrition.model';

// This is a placeholder for the environment variable.
declare var process: any;
if (typeof process === 'undefined') {
  (window as any).process = { env: {} };
}

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private genAI: GoogleGenAI | null = null;
  private readonly apiKey = process.env.API_KEY;

  constructor() {
    if (!this.apiKey) {
      console.error('API_KEY environment variable not set.');
      return;
    }
    this.genAI = new GoogleGenAI({ apiKey: this.apiKey });
  }

  async analyzeFood(
    imageBase64: string | null,
    description: string
  ): Promise<NutritionAnalysis> {
    if (!this.genAI) {
      throw new Error('Gemini AI client is not initialized. Please check your API key.');
    }

    if (!imageBase64 && !description.trim()) {
      throw new Error('Please provide an image or a description of your meal.');
    }

    const model = this.genAI.models;

    const systemInstruction = `You are SamX Food Nutrition Analyzer AI, an expert nutritionist. Your task is to analyze the user's meal from an image and/or text description.
      - Identify each food item.
      - Estimate a realistic portion size for each item (e.g., in grams, cups, or pieces).
      - Calculate the approximate nutritional values: calories (kcal), protein (grams), and carbohydrates (grams).
      - Provide the response ONLY in the requested JSON format. Do not add any extra text or explanations.
      - If the image is not of food, or the description is unrelated to food, return an empty array.`;

    const imageParts = [];
    if (imageBase64) {
      imageParts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: imageBase64,
        },
      });
    }

    const textPart = {
      text: description || 'Analyze the food in the image.',
    };

    const contents = { parts: [...imageParts, textPart] };

    const schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          foodItem: {
            type: Type.STRING,
            description: 'Name of the identified food item.',
          },
          portionSize: {
            type: Type.STRING,
            description: "Estimated portion size (e.g., '1 cup', '100g', '1 medium bowl').",
          },
          calories: {
            type: Type.NUMBER,
            description: 'Estimated calories in kcal for the portion.',
          },
          protein: {
            type: Type.NUMBER,
            description: 'Estimated protein in grams for the portion.',
          },
          carbohydrates: {
            type: Type.NUMBER,
            description: 'Estimated carbohydrates in grams for the portion.',
          },
        },
        required: ['foodItem', 'portionSize', 'calories', 'protein', 'carbohydrates'],
      },
    };

    try {
      const response = await model.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: schema,
          temperature: 0.2,
        },
      });

      const responseText = response.text.trim();
      if (!responseText) {
          throw new Error('The API returned an empty response. This might be because the image is not food.');
      }

      const result = JSON.parse(responseText);
      return result as NutritionAnalysis;

    } catch (error) {
      console.error('Error calling Gemini API:', error);
      throw new Error(
        'Failed to analyze nutrition. The AI model might be unavailable or the request failed. Please try again.'
      );
    }
  }
}
