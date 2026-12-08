import { countryName } from "./countries";
import { goalLabel, type Goal } from "./profile";

export function validateMealInput(input: unknown): { imageDataUrl: string; country: string; goal: Goal } {
  if (!input || typeof input !== "object") throw new Error("Meal photo and country are required.");
  const data = input as { imageDataUrl?: unknown; country?: unknown; goal?: unknown };
  if (typeof data.imageDataUrl !== "string" || !data.imageDataUrl.startsWith("data:image/")) {
    throw new Error("A meal image is required.");
  }
  if (typeof data.country !== "string" || !countryName(data.country)) {
    throw new Error("Please select your country before analyzing a meal.");
  }
  if (data.goal !== "lose" && data.goal !== "maintain" && data.goal !== "gain") {
    throw new Error("Please select a weight goal.");
  }
  return { imageDataUrl: data.imageDataUrl, country: data.country, goal: data.goal };
}

export function mealContext(country: string, goal: Goal): string {
  return `Selected country: ${countryName(country)}. Goal: ${goalLabel(goal)}. Use the selected country as context for local food names, typical recipes, ingredients, cooking methods, and portions, but prioritize the visible food and do not assume every dish belongs to that country's cuisine. Calories depend on ingredients and portions, not nationality. Include a short dietSuggestion in English with practical locally available foods and meal adjustments suitable for the selected goal. Do not invent a daily calorie target; the app calculates that separately. Do not prescribe restrictive dieting for children. If no food is visible, leave dietSuggestion empty.`;
}