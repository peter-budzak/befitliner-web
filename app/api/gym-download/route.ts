export function GET(request: Request) {
  const android = /android/i.test(request.headers.get("user-agent") || "");
  return new Response(null, {
    status: 302,
    headers: {
      Location: android
        ? "https://play.google.com/store/apps/details?id=com.fitliner.app"
        : "https://apps.apple.com/sk/app/fitliner/id6760855966",
      "Cache-Control": "no-store",
      Vary: "User-Agent",
    },
  });
}
