export type Goal = "lose" | "maintain" | "gain";

export type UserProfile = {
  age: number;
  weightKg: number;
  heightCm: number;
  goal: Goal;
};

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
      return parsed;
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