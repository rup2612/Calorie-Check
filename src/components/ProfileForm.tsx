import { useState } from "react";
import { saveProfile, type Goal, type UserProfile } from "@/lib/profile";
import { countries, countryName } from "@/lib/countries";
import { Button } from "@/components/ui/button";

type Props = {
  initial?: UserProfile | null;
  onSaved: (profile: UserProfile) => void;
  onCancel?: () => void;
};

export function ProfileForm({ initial, onSaved, onCancel }: Props) {
  const [age, setAge] = useState(initial?.age?.toString() ?? "");
  const [weight, setWeight] = useState(initial?.weightKg?.toString() ?? "");
  const [height, setHeight] = useState(initial?.heightCm?.toString() ?? "");
  const [goal, setGoal] = useState<Goal>(initial?.goal ?? "lose");
  const [country, setCountry] = useState(initial?.country ?? "");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ageNum = Number(age);
    const wNum = Number(weight);
    const hNum = Number(height);
    if (!Number.isFinite(ageNum) || ageNum < 5 || ageNum > 120) {
      setError("Please enter an age between 5 and 120.");
      return;
    }
    if (!Number.isFinite(wNum) || wNum < 20 || wNum > 400) {
      setError("Please enter a weight between 20 and 400 kg.");
      return;
    }
    if (!Number.isFinite(hNum) || hNum < 80 || hNum > 260) {
      setError("Please enter a height between 80 and 260 cm.");
      return;
    }
    if (!countryName(country)) {
      setError("Please select your country.");
      return;
    }
    const profile: UserProfile = {
      age: Math.round(ageNum),
      weightKg: Math.round(wNum * 10) / 10,
      heightCm: Math.round(hNum),
      goal,
      country,
    };
    saveProfile(profile);
    onSaved(profile);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-border bg-card p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-foreground">Tell us about you</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        We use these details to personalize your calorie insights.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-foreground">Age</span>
          <input
            type="number"
            inputMode="numeric"
            min={5}
            max={120}
            required
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. 28"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-foreground">Weight (kg)</span>
          <input
            type="number"
            inputMode="decimal"
            min={20}
            max={400}
            step="0.1"
            required
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. 70"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-foreground">Height (cm)</span>
          <input
            type="number"
            inputMode="numeric"
            min={80}
            max={260}
            required
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            placeholder="e.g. 175"
          />
        </label>
      </div>

      <label className="mt-5 block">
        <span className="mb-1 block text-xs font-medium text-foreground">Country</span>
        <select
          aria-label="Country"
          required
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="" disabled>Select country</option>
          {countries.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}
        </select>
      </label>

      <fieldset className="mt-5">
        <legend className="mb-2 text-xs font-medium text-foreground">Target</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            [
              { value: "lose", label: "Lose weight" },
              { value: "maintain", label: "Maintain" },
              { value: "gain", label: "Gain weight" },
            ] as { value: Goal; label: string }[]
          ).map((opt) => (
            <label
              key={opt.value}
              className={`flex cursor-pointer items-center justify-center rounded-md border px-3 py-2 text-sm transition-colors ${
                goal === opt.value
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-input bg-background text-muted-foreground hover:bg-accent"
              }`}
            >
              <input
                type="radio"
                name="goal"
                value={opt.value}
                checked={goal === opt.value}
                onChange={() => setGoal(opt.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Save & continue
        </Button>
      </div>
    </form>
  );
}