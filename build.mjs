import { metadata, introduction, publishSearchFiles } from "./search.mjs";
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const result = await build({
  entryPoints: ["src/main.jsx"],
  loader: { ".csv": "text" },
  bundle: true,
  minify: true,
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});
const js = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const licenses =
  JSON.parse(readFileSync("src/vectors.json", "utf8")).license +
  "\n" +
  ["papaparse", "lucide-react", "react", "react-dom", "scheduler"]
    .map(
      (pkg) =>
        pkg + "\n" + readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"),
    )
    .join("\n\n")
    .replaceAll("--", "—");
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${metadata}<meta name="theme-color" content="#171a30"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23171a30'/%3E%3Cpath d='M6 14v4m5-10v16m5-19v22m5-17v12m5-8v4' stroke='%23cbff77' stroke-width='2.5'/%3E%3C/svg%3E"><style>${readFileSync("src/style.css", "utf8")}</style><!-- Third-party notices
${licenses}
--></head><body><div id="root">${introduction}</div><script>${js}</script></body></html>`,
);

publishSearchFiles();

// Keep the same offline demo. Hosted builds also bundle a self-contained Worker.
import { existsSync, copyFileSync } from "node:fs";
if (existsSync(".openai/hosting.json")) {
  const files = Object.fromEntries(
    ["index.html", "robots.txt", "sitemap.xml"].map((f) => [
      "/" + f,
      readFileSync("dist/" + f, "utf8"),
    ]),
  );
  mkdirSync("dist/.openai", { recursive: true });
  copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
  await build({
    entryPoints: ["src/worker.js"],
    bundle: true,
    format: "esm",
    platform: "browser",
    outfile: "dist/server/index.js",
    banner: { js: "const PUBLIC_FILES=" + JSON.stringify(files) + ";" },
  });
}
