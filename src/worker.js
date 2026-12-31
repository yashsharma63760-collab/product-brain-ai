import { cloud } from "./cloud.js";
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/")) {
      try {
        return await cloud(request, env.DB);
      } catch {
        return Response.json(
          { error: "Cloud service unavailable. Refresh and try again." },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      }
    }
    const file = path === "/" ? "/index.html" : path;
    if (!Object.hasOwn(PUBLIC_FILES, file))
      return new Response("Not found", { status: 404 });
    return new Response(PUBLIC_FILES[file], {
      headers: {
        "Content-Type":
          (file.endsWith(".xml")
            ? "application/xml"
            : file.endsWith(".txt")
              ? "text/plain"
              : "text/html") + "; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  },
};
