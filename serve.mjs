import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const idx = process.argv.indexOf("--port");
const port = Number(idx > 0 ? process.argv[idx+1] : process.env.PORT) || 4173;
createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/api/session") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ signedIn: false, offline: true }));
    return;
  }
  const file = path === "/" ? "/index.html" : path;
  if (!["/index.html", "/sitemap.xml", "/robots.txt"].includes(file)) {
    res.writeHead(404);
    res.end("Cloud features require the hosted version.");
    return;
  }
  res.setHeader(
    "Content-Type",
    file.endsWith("html")
      ? "text/html; charset=utf-8"
      : file.endsWith("xml")
        ? "application/xml"
        : "text/plain",
  );
  res.end(readFileSync("dist" + file));
}).listen(port, "127.0.0.1", () =>
  console.log("Open http://127.0.0.1:" + port),
);
