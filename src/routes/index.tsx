import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { analyzeMeal, type MealAnalysis } from "@/lib/analyze-meal.functions";

export const Route = createFileRoute("/")({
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
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<MealAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const raw = await fileToDataUrl(file);
      const compressed = await downscale(raw);
      setPreview(compressed);
      const res = await analyze({ data: { imageDataUrl: compressed } });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setPreview(null);
    setResult(null);
    setError(null);
    if (cameraRef.current) cameraRef.current.value = "";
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

        {!preview && (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-2xl">
              📸
            </div>
            <p className="mb-6 text-sm text-muted-foreground">
              Snap a fresh photo or pick one from your gallery.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                onClick={() => cameraRef.current?.click()}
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
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />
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
