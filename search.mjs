import { writeFileSync } from "node:fs";

const url = "https://product-brain-ai.lastbrink2048.chatgpt.site/";
const title =
  "Product Brain AI | Customer feedback prioritization by Yash Sharma";
const description =
  "Analyze customer feedback from a CSV, compare product priorities by impact and effort, and build a roadmap linked to the original comments.";
const schema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Product Brain AI",
  url,
  description,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web browser",
  author: {
    "@type": "Person",
    name: "Yash Sharma",
    url: "https://github.com/yashsharma63760-collab",
  },
};

export const metadata = `
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="author" content="Yash Sharma">
<meta name="google-site-verification" content="UPSawbyiME1TDmsKDQ4efmB65Vbta4Y3WAWcjkeDGdk">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
export const introduction = `<main class="shell"><h1>Product Brain AI</h1>
<p>Prioritize customer feedback and build a product roadmap with Product Brain AI by Yash Sharma.</p>
<p>Import a CSV, compare feature requests with blockers, inspect the original comments and adjust engineering effort. Feedback is processed locally in your browser.</p>
<noscript>Turn on JavaScript to use the interactive dashboard.</noscript></main>`;
export function publishSearchFiles() {
  writeFileSync(
    "dist/robots.txt",
    `User-agent: *
Allow: /
Sitemap: ${url}sitemap.xml
`,
  );
  writeFileSync(
    "dist/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>
`,
  );
}
