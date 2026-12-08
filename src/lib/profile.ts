export type Goal = "lose" | "maintain" | "gain";

export type UserProfile = {
  age: number;
  weightKg: number;
  heightCm: number;
  goal: Goal;
  country: string;
};

/**
 * Estimate daily calorie target using Mifflin-St Jeor with a gender-neutral
 * average (averages the +5 male and -161 female constants), then applies a
 * light-activity factor (1.375) and adjusts for the user's goal.
 */
export function dailyCalorieTarget(profile: UserProfile): number {
  const bmr = 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age - 78;
  const tdee = bmr * 1.375;
  const adjustment = profile.goal === "lose" ? -500 : profile.goal === "gain" ? 500 : 0;
  return Math.round(tdee + adjustment);
}


const KEY = "snapcalories.profile";

export function loadProfile(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (
      typeof parsed.age === "number" &&
      typeof parsed.weightKg === "number" &&
      typeof parsed.heightCm === "number" &&
      (parsed.goal === "lose" || parsed.goal === "maintain" || parsed.goal === "gain")
    ) {
      return { ...parsed, country: typeof parsed.country === "string" ? parsed.country : "" };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: UserProfile) {
  window.localStorage.setItem(KEY, JSON.stringify(profile));
}

export function clearProfile() {
  window.localStorage.removeItem(KEY);
}

export function goalLabel(goal: Goal): string {
  return goal === "lose" ? "Lose weight" : goal === "gain" ? "Gain weight" : "Maintain weight";
}