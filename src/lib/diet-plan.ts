import { dailyCalorieTarget, type UserProfile } from "./profile";

export function normalDietPlan(profile: UserProfile) {
  const meals = profile.country === "IN" ? [
    { name: "Breakfast", suggestion: "Try vegetable poha or oats, with plain curd or eggs and a piece of fruit." },
    { name: "Lunch", suggestion: "Have roti or rice with dal, beans, paneer or chicken, plus cooked vegetables and salad." },
    { name: "Snack", suggestion: "Choose fruit with plain curd, roasted chana or a small handful of nuts." },
    { name: "Dinner", suggestion: "Enjoy roti or rice with vegetables and dal, tofu, paneer, fish or chicken." },
  ] : [
    { name: "Breakfast", suggestion: "Try oats or whole-grain toast with eggs or plain yogurt and a piece of fruit." },
    { name: "Lunch", suggestion: "Pair a locally available whole grain with beans, tofu, fish or chicken and plenty of vegetables." },
    { name: "Snack", suggestion: "Choose seasonal fruit with plain yogurt or a small handful of nuts." },
    { name: "Dinner", suggestion: "Combine vegetables with beans, tofu, fish or chicken and a serving of rice, potatoes or whole grains." },
  ];
  const guidance = profile.age < 18
    ? "Focus on regular balanced meals and healthy growth. Ask a qualified healthcare professional for age-appropriate advice instead of restricting calories."
    : profile.goal === "lose"
      ? "For weight loss, keep meals balanced, include protein and vegetables, and moderate portions of oils, sweets and sugary drinks. Avoid skipping meals."
      : profile.goal === "gain"
        ? "For weight gain, increase portions gradually and add nourishing extras such as nuts, yogurt or an extra serving of whole grains."
        : "To maintain weight, keep regular balanced meals and consistent portions, adjusting to your hunger and activity.";
  return {
    meals,
    guidance,
    dailyCalories: profile.age < 18 ? null : dailyCalorieTarget(profile),
  };
}