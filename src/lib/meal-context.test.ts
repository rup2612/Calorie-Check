import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { mealContext, validateMealInput } from "./meal-context";
import { dailyCalorieTarget } from "./profile";

describe("country-aware meal analysis", () => {
  test("passes the selected country and goal to meal analysis", () => {
    assert.deepEqual(validateMealInput({ imageDataUrl: "data:image/jpeg;base64,abc", country: "IN", goal: "lose" }),
      { imageDataUrl: "data:image/jpeg;base64,abc", country: "IN", goal: "lose" });
    assert.ok(mealContext("IN", "lose").includes("Selected country: India. Goal: Lose weight."));
    assert.ok(mealContext("CA", "gain").includes("Selected country: Canada. Goal: Gain weight."));
  });
  test("requires a valid country instead of silently assuming one", () => {
    for (const country of ["", "XX", undefined]) {
      assert.throws(() => validateMealInput({ imageDataUrl: "data:image/jpeg;base64,abc", country, goal: "maintain" }), /select your country/);
    }
  });
  test("country does not change the personalized calorie calculation", () => {
    const profile = { age: 28, weightKg: 70, heightCm: 175, goal: "lose" as const };
    assert.equal(dailyCalorieTarget({ ...profile, country: "IN" }), 1667);
    assert.equal(dailyCalorieTarget({ ...profile, country: "CA" }), 1667);
  });
});