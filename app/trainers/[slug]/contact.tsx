"use client";
import Image from "next/image";
import { useRef } from "react";
import { trainerCopy, type TrainerLocale } from "../trainer-locale";
export function ContactButton({
  label,
  primary = false,
}: {
  label: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={primary ? "pt-primary" : "pt-contact-link"}
      onClick={() => {
        const modal = document.getElementById("trainer-contact");
        if (modal instanceof HTMLDialogElement) modal.showModal();
      }}
    >
      {label} ↗
    </button>
  );
}
export function ContactDialog({
  name,
  profile,
  close,
  locale,
}: {
  name: string;
  profile: string;
  close: string;
  locale: TrainerLocale;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = trainerCopy(locale);
  return (
    <dialog
      ref={ref}
      id="trainer-contact"
      aria-labelledby="contact-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div>
        <button
          type="button"
          aria-label={close}
          onClick={() => ref.current?.close()}
        >
          ×
        </button>
        <small>FITLINER</small>
        <h2 id="contact-heading">{name}</h2>
        <a className="pt-primary" href={profile}>
          {t.app} ↗
        </a>
        <div className="pt-download">
          {["App Store", "Google Play"].map((label, i) => (
            <a
              key={label}
              href={
                i
                  ? "https://play.google.com/store/apps/details?id=com.fitliner.app"
                  : "https://apps.apple.com/app/id6760855966"
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                unoptimized
                width={22}
                height={24}
                alt=""
                src={
                  "https://www.befitliner.com/badge/" +
                  (i ? "googleplay" : "appstore") +
                  ".png"
                }
              />
              {label}
            </a>
          ))}
        </div>
      </div>
    </dialog>
  );
}
