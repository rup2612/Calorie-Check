import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { normalDietPlan } from "./diet-plan";

const profile = { age: 28, weightKg: 70, heightCm: 175, country: "IN" };

describe("normal diet plan without a photo", () => {
  test("provides a full day of meals without image input", () => {
    assert.deepEqual(normalDietPlan({ ...profile, goal: "maintain" }).meals.map((meal) => meal.name),
      ["Breakfast", "Lunch", "Snack", "Dinner"]);
  });
  test("uses the weight-loss target and guidance", () => {
    const plan = normalDietPlan({ ...profile, goal: "lose" });
    assert.equal(plan.dailyCalories, 1667);
    assert.match(plan.guidance, /For weight loss/);
  });
  test("uses the maintenance target and guidance", () => {
    const plan = normalDietPlan({ ...profile, goal: "maintain" });
    assert.equal(plan.dailyCalories, 2167);
    assert.match(plan.guidance, /To maintain weight/);
  });
  test("uses the weight-gain target and guidance", () => {
    const plan = normalDietPlan({ ...profile, goal: "gain" });
    assert.equal(plan.dailyCalories, 2667);
    assert.match(plan.guidance, /For weight gain/);
  });
  test("offers Indian examples without changing calories by country", () => {
    const india = normalDietPlan({ ...profile, goal: "maintain" });
    const canada = normalDietPlan({ ...profile, country: "CA", goal: "maintain" });
    assert.match(india.meals[1]!.suggestion, /roti/);
    assert.match(canada.meals[1]!.suggestion, /locally available/);
    assert.equal(india.dailyCalories, canada.dailyCalories);
  });
  test("avoids calorie restriction advice for children", () => {
    const plan = normalDietPlan({ ...profile, age: 12, goal: "lose" });
    assert.equal(plan.dailyCalories, null);
    assert.match(plan.guidance, /healthy growth/);
  });
});