"use client";

import Image from "next/image";
import { ActionForm } from "./action-form";
import { input } from "./ui";
import { uploadCover } from "@/app/actions/cover";

export function CoverForm({ eventId, current }: { eventId: string; current: string | null }) {
  return (
    <section id="cover" className="mt-12 border-t border-ink/15 pt-8">
      <h2 className="text-xl font-bold">Cover image</h2>
      <p className="mt-1 text-sm text-muted">Shown behind the title on your invitation. JPG, PNG or WebP, up to 5 MB.</p>
      {current && <Image src={current} alt="Current cover" width={640} height={320} className="mt-4 h-40 w-auto rounded-sm object-cover" />}
      <div className="mt-4 max-w-md">
        <ActionForm action={uploadCover.bind(null, eventId)} submit={current ? "Replace image" : "Upload image"}>
          <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" required aria-label="Cover image file" className={input} />
        </ActionForm>
      </div>
    </section>
  );
}
