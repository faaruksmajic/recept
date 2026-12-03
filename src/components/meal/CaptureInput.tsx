"use client";

import { useRef, useState } from "react";
import { recognizeMealAction } from "@/app/dodaj/actions";
import type { SuggestedItem } from "@/domain/suggestion";
import { resizeImage } from "@/lib/resizeImage";
import type { Dish } from "@/store/types";
import { ManualPicker } from "./ManualPicker";
import { cardClass, offlineMessage, primaryButton, secondaryButton } from "./styles";

type Status =
  | { kind: "idle" }
  | { kind: "recognizing" }
  | { kind: "offline" }
  /** Recognition gave nothing usable: a short reason and the dish list. */
  | { kind: "manual"; message: string }
  /** The photo could not be used: describe the meal in words instead. */
  | { kind: "typeInstead"; message: string };

const MANUAL_MESSAGES: Record<string, string> = {
  refused: "Ovo ne mogu prepoznati kao obrok. Izaberi jelo s liste.",
  empty: "Nisam prepoznao nijedno jelo. Izaberi jelo s liste.",
  timeout: "Prepoznavanje je trajalo predugo. Izaberi jelo s liste.",
  api_error: "Prepoznavanje nije uspjelo. Izaberi jelo s liste.",
  unavailable: "Prepoznavanje trenutno nije uključeno. Izaberi jelo s liste.",
};
const PHOTO_UNREADABLE = "Ovu sliku ne mogu otvoriti. Napiši šta si jeo.";

/**
 * Photo (camera or gallery) or a sentence, typed or dictated with the phone's
 * keyboard. The photo is shrunk in the browser and only sent for recognition.
 */
export function CaptureInput({
  dishes,
  onRecognized,
  onPick,
}: {
  dishes: readonly Dish[];
  onRecognized: (items: SuggestedItem[]) => void;
  onPick: (dish: Dish) => void;
}) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [text, setText] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const busy = status.kind === "recognizing";
  // One recognition at a time, counted from the moment a photo is picked: a second
  // result arriving later would replace the confirm screen and the edits made there.
  const inFlight = useRef(false);

  async function recognize(form: FormData) {
    if (!navigator.onLine) {
      inFlight.current = false;
      setStatus({ kind: "offline" });
      return;
    }
    inFlight.current = true;
    setStatus({ kind: "recognizing" });
    try {
      const result = await recognizeMealAction(form);
      if (result.ok) {
        onRecognized(result.items);
      } else if (result.error === "bad_image" || result.error === "too_large") {
        setStatus({ kind: "typeInstead", message: PHOTO_UNREADABLE });
        textRef.current?.focus();
      } else if (result.error === "no_input") {
        setStatus({ kind: "idle" });
        textRef.current?.focus();
      } else {
        setStatus({ kind: "manual", message: MANUAL_MESSAGES[result.error] });
      }
    } catch (error) {
      // A failed request is a TypeError from fetch; anything else is a server failure.
      if (!navigator.onLine || error instanceof TypeError) setStatus({ kind: "offline" });
      else setStatus({ kind: "manual", message: MANUAL_MESSAGES.api_error });
    } finally {
      inFlight.current = false;
    }
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || inFlight.current) return;
    inFlight.current = true;
    setStatus({ kind: "recognizing" });
    let image: Blob;
    try {
      image = await resizeImage(file);
    } catch {
      inFlight.current = false;
      setStatus({ kind: "typeInstead", message: PHOTO_UNREADABLE });
      textRef.current?.focus();
      return;
    }
    const form = new FormData();
    form.set("image", new File([image], "obrok.jpg", { type: "image/jpeg" }));
    await recognize(form);
  }

  function onSubmitText(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    if (!text.trim()) {
      textRef.current?.focus();
      return;
    }
    const form = new FormData();
    form.set("text", text);
    void recognize(form);
  }

  return (
    <div className="space-y-4">
      <section className={cardClass}>
        <div className="grid grid-cols-2 gap-3">
          <label className={`flex cursor-pointer items-center justify-center ${primaryButton} ${busy ? "pointer-events-none opacity-50" : ""}`}>
            Slikaj tanjir
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy} onChange={onPhoto} />
          </label>
          <label className={`flex cursor-pointer items-center justify-center ${secondaryButton} ${busy ? "pointer-events-none opacity-50" : ""}`}>
            Iz galerije
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={onPhoto} />
          </label>
        </div>

        <form onSubmit={onSubmitText} className="mt-5">
          <label htmlFor="meal-text" className="block text-sm font-medium text-tinta">
            Šta si jeo?
          </label>
          <textarea
            id="meal-text"
            ref={textRef}
            rows={2}
            maxLength={500}
            placeholder="npr. grah i dvije kriške hljeba"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-1.5 block w-full resize-none rounded-xl border border-siva/40 bg-papir px-4 py-3 text-base text-tinta outline-none focus:border-paprika focus:ring-2 focus:ring-paprika/30"
          />
          <p className="mt-1.5 text-sm text-siva">Možeš i izgovoriti: dodirni mikrofon na tastaturi.</p>
          <button type="submit" disabled={busy} className={`mt-3 w-full ${secondaryButton}`}>
            Prepoznaj
          </button>
        </form>
      </section>

      {status.kind === "recognizing" && (
        <p role="status" className="rounded-xl bg-karton px-4 py-3 text-base font-medium text-tinta">
          Prepoznajem obrok…
        </p>
      )}

      {status.kind === "offline" && (
        <div role="alert" className="rounded-xl bg-karton px-4 py-3">
          <p className="text-base font-medium text-paprika-tamna">{offlineMessage}</p>
          <button type="button" onClick={() => setStatus({ kind: "idle" })} className="mt-2 min-h-11 text-sm font-semibold text-paprika">
            Pokušaj ponovo
          </button>
        </div>
      )}

      {status.kind === "typeInstead" && (
        <p role="alert" className="rounded-xl bg-karton px-4 py-3 text-base font-medium text-paprika-tamna">
          {status.message}
        </p>
      )}

      {status.kind === "manual" && (
        <section className={cardClass}>
          <p role="alert" className="text-base font-medium text-paprika-tamna">
            {status.message}
          </p>
          <div className="mt-3">
            <ManualPicker dishes={dishes} onPick={onPick} />
          </div>
        </section>
      )}
    </div>
  );
}
