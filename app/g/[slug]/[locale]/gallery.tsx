"use client";
import { useRef, useState } from "react";
import Image from "next/image";
export default function Gallery({
  photos,
  title,
  all,
  close,
}: {
  photos: string[];
  title: string;
  all: string;
  close: string;
}) {
  const [index, set] = useState(0),
    dialog = useRef<HTMLDialogElement>(null);
  function move(d: number) {
    set((i) => (i + d + photos.length) % photos.length);
  }
  return (
    <>
      <div className="mosaic">
        {photos.slice(0, 5).map((src, i) => (
          <button
            key={src + i}
            onClick={() => {
              set(i);
              dialog.current?.showModal();
            }}
          >
            <Image
              unoptimized
              width={800}
              height={520}
              src={src}
              alt={title + " " + (i + 1)}
            />
            {i === 0 && photos.length > 1 && (
              <span>
                {all} · {photos.length}
              </span>
            )}
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <button onClick={() => dialog.current?.close()}>{close} ×</button>
        {photos[index] && (
          <Image
            unoptimized
            width={1600}
            height={1000}
            src={photos[index]}
            alt={title + " " + (index + 1)}
          />
        )}
        <div>
          <button aria-label="←" onClick={() => move(-1)}>
            ←
          </button>
          {index + 1} / {photos.length}
          <button aria-label="→" onClick={() => move(1)}>
            →
          </button>
        </div>
      </dialog>
    </>
  );
}
