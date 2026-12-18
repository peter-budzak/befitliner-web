"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { trainerLocales, trainerCopy } from "../trainer-locale";
import "./site-editor.css";

const names = {
  features: "Špecializácie",
  about: "O mne",
  gallery: "Galéria",
  video: "Video",
  prices: "Služby a ceny",
  reviews: "Recenzie",
  faq: "Časté otázky",
  contact: "Kontakt",
};
type Section = keyof typeof names;
type Fields = Record<string, unknown>;
type Site = {
  id: string;
  display_name: string;
  slug: string;
  content: Fields;
  revision: number;
};
type Dns = {
  domain?: string;
  state: string;
  records?: { type: string; domain: string; value: string }[];
};
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
const string = (v: unknown) => (typeof v === "string" ? v : "");
const bucket = supabase.storage.from("trainer-site");
async function compress(file: File, logo: boolean) {
  const img = await createImageBitmap(file);
  const ratio = Math.min(
    1,
    (logo ? 720 : 1920) / Math.max(img.width, img.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * ratio));
  canvas.height = Math.max(1, Math.round(img.height * ratio));
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, logo ? "image/png" : "image/jpeg", 0.82),
  );
  if (!blob || blob.size > 2097152)
    throw Error("Použi menšiu fotku. Limit po úprave je 2 MB.");
  return blob;
}
function Domain({ id }: { id: string }) {
  const [state, set] = useState<Dns>({ state: "loading" });
  const [name, change] = useState("");
  const [message, say] = useState("");
  const [busy, lock] = useState(false);
  useEffect(() => {
    let cancelled = false;
    async function read() {
      try {
        const data = await callDomain(id, "status");
        if (!cancelled) set(data);
      } catch {
        if (!cancelled) set({ state: "error" });
      }
    }
    void read();
    return () => {
      cancelled = true;
    };
  }, [id]);
  async function run(action: string) {
    if (
      busy ||
      (action === "remove" &&
        !confirm("Odpojiť doménu? Adresa Fitliner zostane dostupná."))
    )
      return;
    lock(true);
    say("");
    try {
      set(
        await callDomain(
          id,
          action,
          state.domain || name,
          state.records?.[0]?.value.split("=").pop(),
        ),
      );
    } catch (e) {
      say(e instanceof Error ? e.message : "Skús znova.");
    } finally {
      lock(false);
    }
  }
  return (
    <details>
      <summary>Vlastná doména {state.domain && " · " + state.domain}</summary>
      <p>
        Pripojením domény nahradíš jej doterajší web. Ponechaj e-mailové záznamy
        MX.
      </p>
      {state.state === "loading" ? (
        "Načítavam…"
      ) : state.state === "error" ? (
        <button onClick={() => run("status")}>Načítať znova</button>
      ) : state.state === "empty" ? (
        <>
          <input
            value={name}
            aria-label="Doména"
            placeholder="mojtrener.sk"
            onChange={(e) => change(e.target.value)}
          />
          <button disabled={busy || !name} onClick={() => run("start")}>
            Pripojiť doménu
          </button>
        </>
      ) : (
        <>
          <p>
            {state.state === "active"
              ? "Doména je aktívna."
              : state.state === "removing"
                ? "Dokonči odpojenie."
                : "Vlož tieto záznamy u registrátora a over DNS. Po overení TXT sa zobrazia ďalšie záznamy."}
          </p>
          {state.records?.map((r) => (
            <div key={r.domain + r.type + r.value}>
              <b>
                {r.type} · {r.domain}
              </b>
              <code>{r.value}</code>
            </div>
          ))}
          <button disabled={busy} onClick={() => run("check")}>
            {busy ? "Kontrolujem…" : "Overiť DNS a HTTPS"}
          </button>
          <button disabled={busy} onClick={() => run("remove")}>
            Odpojiť doménu
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
async function callDomain(
  trainer: string,
  action: string,
  domain?: string,
  challenge?: string,
): Promise<Dns> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw Error("Prihlás sa znova.");
  const r = await fetch("/api/trainer-domains", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + data.session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ trainer, action, domain, challenge }),
  });
  const d = await r.json();
  if (!r.ok)
    throw Error(
      (
        {
          invalid: "Zadaj doménu bez cesty.",
          conflict: "Doména je už pripojená.",
          busy: "Počkaj chvíľu a skús znova.",
          disabled: "Pripojenie domén nie je dostupné.",
        } as Record<string, string>
      )[d.error] || "Kontrola zlyhala. Obnov stránku a skús znova.",
    );
  return d;
}
export default function SiteEditor({
  user,
  requested,
}: {
  user: string;
  requested: boolean;
}) {
  const [sites, set] = useState<Site[] | null>(null);
  const [failed, error] = useState(false);
  useEffect(() => {
    let active = true;
    supabase.rpc("my_trainer_sites").then((r) => {
      if (active) {
        set(r.data || []);
        error(!!r.error);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);
  if (!sites?.length)
    return requested ? (
      <p>
        {failed
          ? "Načítanie zlyhalo. Obnov stránku."
          : sites
            ? "Tento účet nemá trénerský profil."
            : "Načítavam…"}
      </p>
    ) : null;
  return (
    <div className="siteEditor">
      {sites.map((s) => (
        <details key={s.id} open={requested && sites.length === 1}>
          <summary>
            Upraviť webstránku · {s.display_name} /{s.slug}
          </summary>
          <Form site={s} />
        </details>
      ))}
    </div>
  );
}
function Form({ site }: { site: Site }) {
  const [c, set] = useState(site.content);
  const [revision, saveRevision] = useState(site.revision);
  const [lang, select] = useState("");
  const [busy, lock] = useState(false);
  const [msg, say] = useState("");
  const photos = strings(c.photos);
  const hidden = strings(c.hidden);
  const order = Array.from(
    new Set([...strings(c.order), ...Object.keys(names)]),
  ).filter((k): k is Section => Object.hasOwn(names, k));
  function update(key: string, value: unknown) {
    set((old) => ({ ...old, [key]: value }));
    say("Neuložené zmeny");
  }
  function field(key: string, label: string, multi = false, translate = true) {
    const local = lang && translate;
    const obj: Fields = local ? (c[lang] as Fields) || {} : c;
    const attrs = {
      value: string(obj[key]),
      maxLength: multi ? 3200 : 200,
      placeholder: local ? string(c[key]) : "",
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) =>
        local
          ? update(lang, { ...obj, [key]: e.target.value })
          : update(key, e.target.value),
    };
    return (
      <label key={key}>
        {label}
        {multi ? <textarea rows={3} {...attrs} /> : <input {...attrs} />}
      </label>
    );
  }
  async function save() {
    lock(true);
    say("Ukladám…");
    try {
      const { data, error } = await supabase.rpc("save_trainer_site", {
        p_id: site.id,
        p_revision: revision,
        p_content: c,
      });
      if (error) {
        say(
          error.message.includes("revision_conflict")
            ? "Iné zariadenie uložilo novšiu verziu. Skopíruj svoje úpravy a obnov stránku."
            : "Uloženie zlyhalo. Skontroluj rozsah obsahu a prihlásenie.",
        );
        return;
      }
      saveRevision(data);
      say("Uložené. Zmeny sú na zverejnenej stránke dostupné po obnovení.");
    } catch {
      say("Skontroluj pripojenie.");
    } finally {
      lock(false);
    }
  }
  function photo(key: string, label: string) {
    const many = key === "photos";
    const files = many ? photos : [string(c[key])].filter(Boolean);
    return (
      <div>
        <label>
          {label}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={many && files.length >= 10}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              lock(true);
              say("Nahrávam…");
              try {
                const blob = await compress(file, key === "logo");
                const name =
                  String(Date.now()) +
                  Math.floor(Math.random() * 10000) +
                  (key === "logo" ? ".png" : ".jpg");
                const { error } = await bucket.upload(
                  site.id + "/" + name,
                  blob,
                  { contentType: blob.type },
                );
                if (error) throw Error("Obrázok sa nepodarilo nahrať.");
                update(key, many ? [...photos, name] : name);
              } catch (e) {
                say(
                  e instanceof Error
                    ? e.message
                    : "Fotku sa nepodarilo spracovať.",
                );
              } finally {
                lock(false);
              }
            }}
          />
        </label>
        {files.map((name, i) => (
          <div className="editRow" key={name}>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={bucket.getPublicUrl(site.id + "/" + name).data.publicUrl}
            >
              {label} {i + 1} ↗
            </a>
            <button
              onClick={() =>
                update(key, many ? photos.filter((n) => n !== name) : "")
              }
            >
              Odobrať
            </button>
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      <a href={"/" + site.slug} target="_blank" rel="noopener noreferrer">
        Otvoriť stránku ↗
      </a>
      <fieldset disabled={busy}>
        <details>
          <summary>Dizajn a obsah stránky</summary>
          <p>
            Fotografie aj texty sú verejné. Použi iba materiály a hodnotenia so
            súhlasom na zverejnenie.
          </p>
          {photo("cover", "Titulná fotografia")}
          {photo("logo", "Logo")}
          {photo("photos", "Galéria")}
          {field(
            "gymSlug",
            "Galéria prepojeného gymu (napr. skfitko)",
            false,
            false,
          )}
          <p>
            Ak nemáš vlastné fotografie, zobrazia sa verejné zábery gymu, ktorý
            ťa uvádza ako trénera.
          </p>
          <label>
            Farba tlačidiel
            <input
              type="color"
              value={string(c.color) || "#8b5cf6"}
              onChange={(e) => update("color", e.target.value)}
            />
          </label>
          {["light", "square"].map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={!!c[k]}
                onChange={(e) => update(k, e.target.checked)}
              />{" "}
              {k === "light" ? "Svetlé pozadie" : "Hranaté tlačidlá"}
            </label>
          ))}
          <label>
            Jazyk obsahu
            <select value={lang} onChange={(e) => select(e.target.value)}>
              <option value="">Základný obsah</option>
              {trainerLocales.map((l) => (
                <option key={l} value={l}>
                  {trainerCopy(l).name}
                </option>
              ))}
            </select>
          </label>
          {field("role", "Špecializácia")}
          {field("headline", "Slogan")}
          {field("about", "O mne, skúsenosti a certifikáty", true)}
          {field("features", "Výhody – každú na nový riadok", true)}
          {field(
            "reviews",
            "Recenzie – každý riadok vo formáte Meno | Hodnotenie",
            true,
          )}
          {field(
            "faq",
            "Časté otázky – každý riadok vo formáte Otázka | Odpoveď",
            true,
          )}
          {field("location", "Miesto tréningov")}
          {field("video", "YouTube URL", false, false)}
          {["phone", "email", "Instagram", "Facebook", "TikTok"].map((k, i) =>
            field(
              k,
              ["Telefón", "E-mail"][i] || k + " (https://)",
              false,
              false,
            ),
          )}
        </details>
        <details>
          <summary>Poradie a viditeľnosť sekcií</summary>
          <p>Služby, ceny a voľné termíny sa načítajú priamo z Fitlinera.</p>
          {order.map((k, i) => (
            <div className="editRow" key={k}>
              <label>
                <input
                  type="checkbox"
                  checked={!hidden.includes(k)}
                  onChange={(e) =>
                    update(
                      "hidden",
                      e.target.checked
                        ? hidden.filter((v) => v !== k)
                        : [...hidden, k],
                    )
                  }
                />{" "}
                {names[k]}
              </label>
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  aria-label={names[k] + (n === 1 ? " nadol" : " nahor")}
                  disabled={!order[i + n]}
                  onClick={() => {
                    const a = order.slice();
                    a.splice(i, 1);
                    a.splice(i + n, 0, k);
                    update("order", a);
                  }}
                >
                  {n === 1 ? "↓" : "↑"}
                </button>
              ))}
            </div>
          ))}
        </details>
        <div className="editRow saveBar">
          <button onClick={save}>Uložiť</button>
          <span role="status">{msg}</span>
        </div>
      </fieldset>
      <Domain id={site.id} />
    </>
  );
}
