import { ImageResponse } from "next/og";
import { supabase } from "@/lib/supabase";
import { LOCALES } from "@/lib/seo";
import { media, obj, str } from "../../../g/[slug]/[locale]/site";

export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; locale: string }> },
) {
  const { slug, locale } = await params;
  if (
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug) ||
    !LOCALES.some((l) => l === locale)
  )
    return new Response(null, { status: 404 });
  const [base, site] = await Promise.all([
    supabase.rpc("get_public_gym_by_slug", { input_slug: slug }).maybeSingle(),
    supabase.rpc("get_gym_site", { input_slug: slug }),
  ]);
  if (base.error || site.error) return new Response(null, { status: 503 });
  const gym = obj(base.data),
    content = obj(obj(site.data).content);
  if (!gym.id) return new Response(null, { status: 404 });
  const name = str(gym.name).slice(0, 64);
  const place = str(gym.address)
    .split(",")
    .slice(0, 2)
    .reverse()
    .join(" · ")
    .slice(0, 86);
  const image =
    media(str(gym.id), content.cover) ||
    media(
      str(gym.id),
      Array.isArray(content.photos) ? content.photos[0] : null,
    );
  let bg = "";
  if (image)
    try {
      const res = await fetch(image, {
        redirect: "error",
        signal: AbortSignal.timeout(3000),
      });
      const type = res.headers.get("content-type")?.split(";")[0];
      if (res.ok && (type === "image/jpeg" || type === "image/png")) {
        const bytes = Buffer.from(await res.arrayBuffer());
        if (bytes.length <= 2097152)
          bg = "data:" + type + ";base64," + bytes.toString("base64");
      }
    } catch {}
  const accent = /^#[a-f0-9]{6}$/i.test(str(content.color))
    ? str(content.color)
    : "#8b5cf6";
  function card(photo: string) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            color: "white",
            backgroundColor: "#100f1b",
            backgroundImage: photo
              ? "url(" + photo + ")"
              : "linear-gradient(135deg,#090a11 10%,#322858 100%)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
              height: "100%",
              padding: "60px 68px",
              backgroundImage:
                "linear-gradient(90deg,rgba(5,5,10,0.94),rgba(5,5,10,0.35))",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                fontSize: 28,
                letterSpacing: 7,
              }}
            >
              FITLINER{" "}
              {content.always === true ? (
                <span
                  style={{
                    marginLeft: 40,
                    letterSpacing: 1,
                    background: accent,
                    borderRadius: 14,
                    padding: "6px 18px",
                  }}
                >
                  24/7
                </span>
              ) : null}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  fontSize: name.length > 32 ? 58 : name.length > 18 ? 76 : 100,
                  fontWeight: 700,
                  letterSpacing: -3,
                  lineHeight: 1.1,
                  wordBreak: "break-word",
                }}
              >
                {name}
              </div>
              <div style={{ fontSize: 31, marginTop: 20 }}>{place}</div>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 25,
                borderLeft: "8px solid " + accent,
                paddingLeft: 18,
              }}
            >
              {slug}.befitliner.com
            </div>
          </div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  }
  let bytes: ArrayBuffer;
  try {
    bytes = await card(bg).arrayBuffer();
  } catch {
    bytes = await card("").arrayBuffer();
  }
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control":
        "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
