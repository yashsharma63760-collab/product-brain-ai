import { createServer } from "node:http";
import { readFileSync } from "node:fs";
createServer((_, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(readFileSync("dist/index.html"));
}).listen(4173, "127.0.0.1", () => console.log("Open http://127.0.0.1:4173"));
