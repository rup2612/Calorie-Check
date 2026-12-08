import { createServerFn } from "@tanstack/react-start";
import { mealContext, validateMealInput } from "./meal-context";

type MealItem = {
  name: string;
  portion: string;
  calories: number;
};

export type MealAnalysis = {
  items: MealItem[];
  totalCalories: number;
  notes: string;
  dietSuggestion: string;
};

export const analyzeMeal = createServerFn({ method: "POST" })
  .inputValidator(validateMealInput)
  .handler(async ({ data }): Promise<MealAnalysis> => {
    const { generateChatCompletion, GatewayError } = await import("@lovable.dev/ai-gateway");
    let content: string;
    try {
      const json = await generateChatCompletion({
        model: "google/gemini-3.8-flash",
        messages: [
          {
            role: "system",
            content:
              "You are a nutritionist. Identify each food item visible in the photo, estimate a realistic portion size, and estimate calories per item. Respond with STRICT JSON matching the requested schema — no prose, no markdown. " + mealContext(data.country, data.goal),
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: 'Analyze this meal photo and return JSON: {"items":[{"name":string,"portion":string,"calories":number}],"totalCalories":number,"notes":string,"dietSuggestion":string}. Notes should be a short caveat about estimate accuracy. If no food is visible, return empty items, totalCalories 0, an empty dietSuggestion, and explain in notes.',
              },
              {
                type: "image_url",
                image_url: { url: data.imageDataUrl },
              },
            ],
          },
        ],
        response_format: { type: "json_object" },
      });
      content = json.choices?.[0]?.message?.content ?? "{}";
    } catch (error) {
      if (error instanceof GatewayError && error.httpStatus === 429) {
        throw new Error("Rate limit reached. Please try again shortly.");
      }
      if (error instanceof GatewayError && error.httpStatus === 402) {
        throw new Error("AI credits exhausted. Add credits in workspace billing.");
      }
      throw new Error("Unable to analyze this meal right now. Please try again later.");
    }
    let parsed: MealAnalysis;
    try {
      parsed = JSON.parse(content) as MealAnalysis;
    } catch {
      throw new Error("Model returned invalid JSON");
    }
    if (!Array.isArray(parsed.items)) parsed.items = [];
    if (typeof parsed.totalCalories !== "number") {
      parsed.totalCalories = parsed.items.reduce(
        (sum, i) => sum + (typeof i.calories === "number" ? i.calories : 0),
        0,
      );
    }
    if (typeof parsed.notes !== "string") parsed.notes = "";
    if (typeof parsed.dietSuggestion !== "string") parsed.dietSuggestion = "";
    return parsed;
  });