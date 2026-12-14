"use client";

import { useState, useTransition } from "react";
import { Camera, LoaderCircle } from "lucide-react";
import type { FormState } from "@/lib/forms";
import { FormMessage } from "./forms";

const MAX_SIDE = 1600;

/** Réduit une photo de téléphone (souvent 4-8 Mo) à ~300 Ko avant l'envoi. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/**
 * Envoi des photos une par une : chaque requête reste petite
 * (Vercel limite le corps d'une requête à 4,5 Mo).
 */
export function PhotoUploader({
  action,
}: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
}) {
  const [state, setState] = useState<FormState>(undefined);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = pending || progress !== null;

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 10);
    e.target.value = "";
    if (files.length === 0) return;
    setState(undefined);

    startTransition(async () => {
      let sent = 0;
      for (const [i, f] of files.entries()) {
        setProgress(`Envoi ${i + 1}/${files.length}…`);
        const fd = new FormData();
        fd.append("photos", await shrink(f));
        const res = await action(undefined, fd);
        if (res?.error) {
          setState({ error: res.error });
          break;
        }
        sent++;
      }
      setProgress(null);
      if (sent === files.length) setState({ success: `${sent} photo(s) ajoutée(s).` });
    });
  }

  return (
    <div className="space-y-3">
      <FormMessage state={state} />
      <input
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        id="photos-input"
        onChange={onChange}
        disabled={busy}
      />
      <label
        htmlFor="photos-input"
        className={`btn-secondary w-full ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        {busy ? <LoaderCircle className="animate-spin" /> : <Camera />}
        {busy ? (progress ?? "Envoi en cours…") : "Ajouter des photos"}
      </label>
    </div>
  );
}
