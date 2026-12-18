import { loadTrainerSite } from "./lib/trainer-site";
import { domainName, gymPath, routeFor } from "./lib/gym-domain";
import { isTrainerLocale } from "./app/trainers/trainer-locale";
import { reserved, validSlug } from "./lib/public-profiles/model";
import { NextRequest, NextResponse } from "next/server";

import { getGymSlugFromHost, gymOrigin } from "./lib/gym-discovery";
import { LOCALES as SITE_LOCALES } from "./lib/seo";

const LOCALES = new Set<string>(SITE_LOCALES);

function localeRequestHeaders(headers: Headers, locale: string | null) {
  const requestHeaders = new Headers(headers);
  requestHeaders.set(
    "x-fitliner-locale",
    locale && isTrainerLocale(locale) ? locale : "en",
  );
  return requestHeaders;
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.toLowerCase().split(":")[0] ?? "";
  const pilot = process.env.FITLINER_DOMAIN_PILOT;
  const trial = Boolean(pilot && (host === pilot || host === "www." + pilot));
  const response = await routeRequest(request, trial);
  if (trial) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}
async function routeRequest(request: NextRequest, trial: boolean) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-fitliner-domain-slug");
  requestHeaders.delete("x-fitliner-trainer-host");
  const rawHost = request.headers.get("host")?.toLowerCase() ?? "";

  const host = rawHost.split(":")[0];
  const native = getGymSlugFromHost(rawHost);
  const external =
    !/(^|\.)(befitliner\.com|vercel\.app|localhost)$/.test(host) &&
    host !== "127.0.0.1" &&
    !rawHost.startsWith("[::1]");
  const pathName = request.nextUrl.pathname;
  let slug = native;
  const deny = (status = 404) =>
    new NextResponse(null, {
      status,
      headers: { "Cache-Control": "no-store" },
    });
  if (
    trial ||
    (process.env.FITLINER_CUSTOM_DOMAINS === "true" &&
      (external ||
        (native &&
          (gymPath(pathName, native, LOCALES) ||
            isTrainerLocale(pathName.slice(1))))))
  ) {
    const key = native || domainName(host);
    if (!key || (external && host !== key && host !== "www." + key))
      return deny();
    try {
      const row = await routeFor(key);
      if (!row && !trial && process.env.TRAINER_STOREFRONT_ENABLED === "true") {
        const site = await loadTrainerSite(key);
        if (site && (external || site.native)) {
          const locale =
            pathName === "/" ? "sk" : pathName.slice(1).replace(/\/$/, "");
          if (!["GET", "HEAD"].includes(request.method)) return deny();
          const origin = "https://" + (site.hostname || host);
          if (pathName === "/robots.txt")
            return new NextResponse(
              "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
              { headers: { "Content-Type": "text/plain" } },
            );
          if (pathName === "/sitemap.xml")
            return new NextResponse(
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
                origin +
                "/sk</loc></url></urlset>",
              { headers: { "Content-Type": "application/xml" } },
            );
          if (!isTrainerLocale(locale)) return deny();
          if (site.hostname && site.hostname !== host) {
            const dest = new URL(origin + "/" + locale);
            dest.search = request.nextUrl.search;
            return NextResponse.redirect(dest, {
              status: 307,
              headers: { "Cache-Control": "no-store" },
            });
          }
          const url = request.nextUrl.clone();
          url.pathname =
            "/trainers/" + site.slug + (locale === "sk" ? "" : "/" + locale);
          requestHeaders.set("x-fitliner-trainer-host", host);
          return NextResponse.rewrite(url, {
            request: { headers: localeRequestHeaders(requestHeaders, locale) },
          });
        }
      }
      if (external && !row) return deny();
      if (
        row &&
        !(native && row.hostname === process.env.FITLINER_DOMAIN_PILOT)
      ) {
        if (
          !["GET", "HEAD"].includes(request.method) ||
          !gymPath(pathName, row.slug, LOCALES)
        )
          return deny();
        if (host !== row.hostname) {
          const dest = new URL("https://" + row.hostname);
          dest.pathname = pathName === "/" ? "/sk" : pathName;
          dest.search = request.nextUrl.search;
          return NextResponse.redirect(dest, {
            status: trial ? 307 : 301,
            headers: { "Cache-Control": "no-store" },
          });
        }
        slug = row.slug;
        requestHeaders.set("x-fitliner-domain-slug", slug);
      }
    } catch {
      if (external) return deny(503);
      // Failure of the optional registry must never disable a Fitliner address.
    }
  }
  if (
    external &&
    !slug &&
    (process.env.VERCEL === "1" ||
      process.env.FITLINER_CUSTOM_DOMAINS === "true")
  )
    return deny();
  if (pathName.startsWith("/api/"))
    return NextResponse.next({ request: { headers: requestHeaders } });
  if (rawHost === "befitliner.com") {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.hostname = "www.befitliner.com";
    canonicalUrl.port = "";
    return NextResponse.redirect(canonicalUrl, 308);
  }

  if (
    request.nextUrl.pathname === "/app" ||
    request.nextUrl.pathname.startsWith("/app/")
  ) {
    const securityHeaders = {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": "frame-ancestors 'self'",
    };
    if (process.env.FITLINER_WEB_APP_ENABLED !== "true") {
      return new NextResponse(null, { status: 404, headers: securityHeaders });
    }
    if (
      request.nextUrl.pathname === "/app" ||
      request.nextUrl.pathname === "/app/"
    ) {
      return NextResponse.redirect(new URL("/app/index.html", request.url), {
        status: 307,
        headers: securityHeaders,
      });
    }
    const response = NextResponse.next();
    Object.entries(securityHeaders).forEach(([key, value]) =>
      response.headers.set(key, value),
    );
    return response;
  }

  const adminHost = rawHost.split(":")[0] === "admin.befitliner.com";
  if (
    adminHost ||
    request.nextUrl.pathname === "/admin" ||
    request.nextUrl.pathname.startsWith("/admin/")
  ) {
    const url = request.nextUrl.clone();
    if (adminHost && url.pathname === "/") url.pathname = "/admin";
    const options = {
      request: { headers: localeRequestHeaders(requestHeaders, "sk") },
    };
    const response =
      adminHost && url.pathname !== request.nextUrl.pathname
        ? NextResponse.rewrite(url, options)
        : NextResponse.next(options);
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "same-origin");
    response.headers.set("X-Frame-Options", "DENY");
    return response;
  }

  const pathLocale =
    request.nextUrl.pathname.split("/").filter(Boolean)[0] ?? null;

  const trainerRoute = request.nextUrl.pathname.match(
    /^\/trainers\/[a-z][a-z0-9-]{2,63}(?:\/([^/]+))?\/?$/,
  );
  if (!slug && trainerRoute) {
    return NextResponse.next({
      request: {
        headers: localeRequestHeaders(requestHeaders, trainerRoute[1] || "sk"),
      },
    });
  }
  // Preserve published legacy trainer storefronts at their existing short URLs.
  const shortSlug = request.nextUrl.pathname.match(
    /^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/,
  )?.[1];
  if (
    !slug &&
    shortSlug &&
    !reserved.has(shortSlug) &&
    process.env.TRAINER_STOREFRONT_ENABLED === "true"
  ) {
    if (process.env.FITLINER_PUBLIC_PROFILES_ENABLED !== "true") {
      const url = request.nextUrl.clone();
      url.pathname = `/trainers/${shortSlug}`;
      return NextResponse.rewrite(url, {
        request: { headers: localeRequestHeaders(requestHeaders, "sk") },
      });
    }
    try {
      const result = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/web_public_entity_v1`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
          },
          body: JSON.stringify({ p_kind: "trainer", p_slug: shortSlug }),
          cache: "no-store",
          signal: AbortSignal.timeout(4000),
        },
      );
      if (!result.ok) throw new Error("Directory unavailable");
      if (await result.json()) {
        const url = request.nextUrl.clone();
        url.pathname = `/trainers/${shortSlug}`;
        return NextResponse.rewrite(url, {
          request: { headers: localeRequestHeaders(requestHeaders, "sk") },
        });
      }
    } catch {
      return new NextResponse("Temporarily unavailable", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  if (!slug && process.env.FITLINER_PUBLIC_PROFILES_ENABLED === "true") {
    const parts = request.nextUrl.pathname.split("/").filter(Boolean);
    if (
      (parts.length === 1 ||
        (parts.length === 2 && (LOCALES.has(parts[1]) || parts[1] === "pl"))) &&
      validSlug(parts[0] ?? "") &&
      !reserved.has(parts[0])
    ) {
      const language = parts[1] ?? "sk";
      const url = request.nextUrl.clone();
      url.pathname = `/u/${parts[0]}/${language}`;
      const response = NextResponse.rewrite(url, {
        request: { headers: localeRequestHeaders(requestHeaders, language) },
      });
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
  }

  if (!slug) {
    return NextResponse.next({
      request: {
        headers: localeRequestHeaders(
          requestHeaders,
          /^\/(u|t|g|gym)\//.test(request.nextUrl.pathname)
            ? request.nextUrl.pathname.split("/")[3] || "sk"
            : pathLocale,
        ),
      },
    });
  }

  const url = request.nextUrl.clone();
  const path = url.pathname;

  if (request.method === "GET" || request.method === "HEAD") {
    // Old language switchers linked to the internal Next.js route on the gym host.
    const [, section, oldSlug, language, ...rest] = path.split("/");
    if (
      path === "/" ||
      (section === "g" &&
        oldSlug === slug &&
        LOCALES.has(language) &&
        !rest.length)
    ) {
      const target = new URL(
        path === "/" ? "/sk" : `/${language}`,
        external ? "https://" + host : gymOrigin(slug),
      );
      target.search = url.search;
      return NextResponse.redirect(target, trial ? 307 : 308);
    }
  }

  if (
    path === "/permanentky" ||
    path === "/permanentky/" ||
    path === "/akcia" ||
    path === "/akcia/"
  ) {
    url.pathname = `/g/${slug}/sk/${path.split("/")[1]}`;
    return NextResponse.rewrite(url, {
      request: { headers: localeRequestHeaders(requestHeaders, "sk") },
    });
  }

  if (path === "/") {
    url.pathname = `/g/${slug}/sk`;
    return NextResponse.rewrite(url, {
      request: { headers: localeRequestHeaders(requestHeaders, "sk") },
    });
  }

  const maybeLocale = path.replace("/", "");

  if (LOCALES.has(maybeLocale)) {
    url.pathname = `/g/${slug}/${maybeLocale}`;
    return NextResponse.rewrite(url, {
      request: { headers: localeRequestHeaders(requestHeaders, maybeLocale) },
    });
  }

  return NextResponse.next({
    request: {
      headers: localeRequestHeaders(
        requestHeaders,
        /^\/(u|t|g|gym)\//.test(request.nextUrl.pathname)
          ? request.nextUrl.pathname.split("/")[3] || "sk"
          : pathLocale,
      ),
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
