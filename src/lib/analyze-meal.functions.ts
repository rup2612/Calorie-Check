import { createServerFn } from "@tanstack/react-start";

type MealItem = {
  name: string;
  portion: string;
  calories: number;
};

export type MealAnalysis = {
  items: MealItem[];
  totalCalories: number;
  notes: string;
};

export const analyzeMeal = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    if (
      !input ||
      typeof input !== "object" ||
      typeof (input as { imageDataUrl?: unknown }).imageDataUrl !== "string"
    ) {
      throw new Error("imageDataUrl (data URL string) is required");
    }
    return input as { imageDataUrl: string };
  })
  .handler(async ({ data }): Promise<MealAnalysis> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("Missing LOVABLE_API_KEY");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are a nutritionist. Identify each food item visible in the photo, estimate a realistic portion size, and estimate calories per item. Respond with STRICT JSON matching the requested schema — no prose, no markdown.",
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: 'Analyze this meal photo and return JSON: {"items":[{"name":string,"portion":string,"calories":number}],"totalCalories":number,"notes":string}. Notes should be a short caveat about estimate accuracy. If no food is visible, return empty items, totalCalories 0, and explain in notes.',
              },
              {
                type: "image_url",
                image_url: { url: data.imageDataUrl },
              },
            ],
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      if (res.status === 429) throw new Error("Rate limit reached. Please try again shortly.");
      if (res.status === 402)
        throw new Error("AI credits exhausted. Add credits in workspace billing.");
      throw new Error(`AI request failed (${res.status}): ${text.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? "{}";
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
    return parsed;
  });