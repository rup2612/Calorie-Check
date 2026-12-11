import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { analyzeMeal, type MealAnalysis } from "@/lib/analyze-meal.functions";
import { loadProfile, goalLabel, dailyCalorieTarget, type UserProfile } from "@/lib/profile";
import { ProfileForm } from "@/components/ProfileForm";
import { countryName } from "@/lib/countries";
import { normalDietPlan } from "@/lib/diet-plan";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SnapCalories — Meal Calories & Local Diet Suggestions" },
    { name: "description", content: "Estimate meal calories from a photo and get personalized daily targets and diet suggestions for your country." },
    { property: "og:title", content: "SnapCalories — Meal Calories & Local Diet Suggestions" },
    { property: "og:description", content: "Photo-based meal estimates with personalized calorie targets and country-aware diet suggestions." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

async function downscale(dataUrl: string, maxDim = 1024): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await new Promise((res, rej) => {
    img.onload = res;
    img.onerror = rej;
  });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function Index() {
  const analyze = useServerFn(analyzeMeal);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<MealAnalysis | null>(null);
  const [showDietPlan, setShowDietPlan] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const p = loadProfile();
    setProfile(p);
    setEditingProfile(!p || !countryName(p.country));
    setProfileLoaded(true);
  }, []);

  function stopStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  useEffect(() => {
    return () => stopStream();
  }, []);

  async function openCamera() {
    setError(null);
    setStarting(true);
    setCameraOpen(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera is not supported on this device/browser.");
      }
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (e) {
      setCameraOpen(false);
      setError(
        e instanceof Error
          ? e.message
          : "Unable to access the camera. Please grant permission and try again.",
      );
    } finally {
      setStarting(false);
    }
  }

  function closeCamera() {
    stopStream();
    setCameraOpen(false);
  }

  async function capturePhoto() {
    if (!profile || !countryName(profile.country)) return;
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    closeCamera();
    setResult(null);
    setLoading(true);
    try {
      const compressed = await downscale(dataUrl);
      setPreview(compressed);
      const res = await analyze({ data: { imageDataUrl: compressed, country: profile.country, goal: profile.goal } });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleFile(file: File) {
    if (!profile || !countryName(profile.country)) return;
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const raw = await fileToDataUrl(file);
      const compressed = await downscale(raw);
      setPreview(compressed);
      const res = await analyze({ data: { imageDataUrl: compressed, country: profile.country, goal: profile.goal } });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setShowDietPlan(false);
    setPreview(null);
    setResult(null);
    setError(null);
    if (galleryRef.current) galleryRef.current.value = "";
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            SnapCalories
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Take a photo of your meal and get an instant calorie estimate.
          </p>
        </header>

        {!profileLoaded ? null : editingProfile ? (
          <ProfileForm
            initial={profile}
            onSaved={(p) => {
              setProfile(p);
              setEditingProfile(false);
            }}
            onCancel={profile ? () => setEditingProfile(false) : undefined}
          />
        ) : (
          <>
            {profile && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm">
                <div className="text-muted-foreground">
                  <span className="font-medium text-foreground">{profile.age}y</span> ·{" "}
                  <span className="font-medium text-foreground">{profile.weightKg}kg</span> ·{" "}
                  <span className="font-medium text-foreground">{profile.heightCm}cm</span> ·{" "}
                  <span className="font-medium text-foreground">{goalLabel(profile.goal)}</span>
                  {" · "}<span className="font-medium text-foreground">{countryName(profile.country)}</span>
                </div>
                <button
                  onClick={() => setEditingProfile(true)}
                  className="rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
                >
                  Edit
                </button>
              </div>
            )}

            {!preview && !showDietPlan && (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-2xl">
              📸
            </div>
            <p className="mb-6 text-sm text-muted-foreground">
              Snap a fresh photo or pick one from your gallery.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                onClick={() => void openCamera()}
                className="w-full rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
              >
                Open camera
              </button>
              <button
                onClick={() => galleryRef.current?.click()}
                className="w-full rounded-md border border-input bg-background px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent sm:w-auto"
              >
                Upload photo
              </button>
            </div>
            <button
              onClick={() => { setError(null); setShowDietPlan(true); }}
              className="mt-4 rounded-md border border-input bg-background px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Skip
            </button>
            <p className="mt-2 text-xs text-muted-foreground">Get a normal daily diet plan without a photo.</p>
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
          </div>
            )}
            {showDietPlan && profile && (() => {
              const plan = normalDietPlan(profile);
              return (
                <section className="rounded-2xl border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-foreground">Your normal diet plan</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    A sample day for {countryName(profile.country)} · {goalLabel(profile.goal)}. No photo was analyzed.
                  </p>
                  {plan.dailyCalories !== null && (
                    <p className="mt-4 rounded-md bg-primary/10 p-4 text-sm font-medium text-foreground">
                      Suggested daily intake: {plan.dailyCalories} kcal
                    </p>
                  )}
                  <p className="mt-4 text-[calc(0.875rem+2pt)] leading-relaxed text-muted-foreground">{plan.guidance}</p>
                  <ul className="mt-5 list-disc space-y-4 pl-5 text-[calc(0.875rem+2pt)] leading-relaxed text-muted-foreground">
                    {plan.meals.map((meal) => (
                      <li key={meal.name}><span className="font-semibold text-foreground">{meal.name}:</span> {meal.suggestion}</li>
                    ))}
                  </ul>
                  <p className="mt-5 text-xs text-muted-foreground">
                    These are general meal examples, not a prescribed menu or measured meal calories. Choose foods that suit your preferences and allergies. Adult calorie targets are rough estimates, not medical advice.
                  </p>
                  <button onClick={reset} className="mt-5 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">
                    Back to photos
                  </button>
                </section>
              );
            })()}
          </>
        )}

        {cameraOpen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-black">
            <div className="relative flex-1 overflow-hidden">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="h-full w-full object-cover"
              />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-white/80">
                  Starting camera…
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-4 bg-black p-6">
              <button
                onClick={closeCamera}
                className="rounded-md border border-white/30 px-4 py-2 text-sm font-medium text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => void capturePhoto()}
                disabled={starting}
                aria-label="Capture photo"
                className="h-16 w-16 rounded-full border-4 border-white bg-white/90 shadow-lg disabled:opacity-50"
              />
              <div className="w-[72px]" />
            </div>
          </div>
        )}

        {preview && (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <img src={preview} alt="Your meal" className="h-64 w-full object-cover sm:h-80" />
            </div>

            {loading && (
              <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                Analyzing your meal…
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                {error}
              </div>
            )}

            {result && (
              <div className="rounded-2xl border border-border bg-card p-6">
                <div className="mb-4 flex items-baseline justify-between">
                  <h2 className="text-lg font-semibold text-foreground">Estimated calories</h2>
                  <span className="text-3xl font-bold text-foreground">
                    {Math.round(result.totalCalories)}
                    <span className="ml-1 text-base font-normal text-muted-foreground">kcal</span>
                  </span>
                </div>

                {profile && (() => {
                  const target = dailyCalorieTarget(profile);
                  return (
                    <div className="mb-5 rounded-md bg-primary/10 p-4 text-sm">
                      <p className="font-medium text-foreground">
                        Suggested daily intake: {target} kcal
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Goal: {goalLabel(profile.goal)}. This meal is about{" "}
                        {Math.round((result.totalCalories / Math.max(1, target)) * 100)}%
                        of your suggested daily target.
                      </p>
                    </div>
                  );
                })()}

                {result.items.length > 0 ? (
                  <ul className="divide-y divide-border">
                    {result.items.map((item, i) => (
                      <li key={i} className="flex items-center justify-between py-3">
                        <div>
                          <p className="text-sm font-medium text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.portion}</p>
                        </div>
                        <span className="text-sm font-semibold text-foreground">
                          {Math.round(item.calories)} kcal
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No food detected in the photo.
                  </p>
                )}
                {result.notes && (
                  <p className="mt-4 rounded-md bg-muted p-3 text-xs text-muted-foreground">
                    {result.notes}
                  </p>
                )}
                {result.dietSuggestion && (
                  <section className="mt-5 border-t border-border pt-4">
                    <h3 className="text-[calc(0.875rem+2pt)] font-semibold text-foreground">Diet suggestions</h3>
                    <ul className="mt-2 list-disc space-y-2 pl-5 text-[calc(0.875rem+2pt)] leading-relaxed text-muted-foreground">
                      {result.dietSuggestion
                        .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
                        .map((suggestion) => suggestion.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
                        .filter(Boolean)
                        .map((suggestion, index) => <li key={index}>{suggestion}</li>)}
                    </ul>
                  </section>
                )}
              </div>
            )}

            <div className="flex justify-center">
              <button
                onClick={reset}
                className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                Try another photo
              </button>
            </div>
          </div>
        )}

        <p className="mt-10 text-center text-xs text-muted-foreground">
          Estimates are AI-generated and may vary. Not medical advice.
        </p>
      </div>
    </div>
  );
}
