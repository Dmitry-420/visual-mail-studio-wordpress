// scripts/build-static.mjs
import * as esbuild from "esbuild";
import { cp, mkdir, rm, copyFile, writeFile } from "node:fs/promises";

const OUT = "docs";

// 1. чистим docs
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

// 2. JS-бандл демо
await esbuild.build({
  entryPoints: ["src/app.jsx"],
  bundle: true,
  minify: true,
  format: "iife",
  target: ["es2020"],
  outfile: `${OUT}/app.js`,
    loader: {
    ".js": "jsx",
    ".html": "text",
    ".jpg": "dataurl",
    ".png": "dataurl",
    ".svg": "dataurl",
  },
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});

// 3. статика демо
await copyFile("assets/app.css", `${OUT}/app.css`);
await copyFile("src/slots.json", `${OUT}/slots.json`);
await copyFile("assets/demo.html", `${OUT}/demo.html`);
await cp("assets/templates", `${OUT}/templates`, { recursive: true });

// 4. лендинг (index.html) — он лежит в assets/index.html
await copyFile("assets/index.html", `${OUT}/index.html`);

// 5. 404
await writeFile(
  `${OUT}/404.html`,
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 — Page not found</title>
<style>
  :root { color-scheme: dark; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    background: #1d2327; color: #f0f0f1;
    font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  main { max-width: 560px; padding: 40px 24px; text-align: center; }
  h1 { margin: 0 0 12px; font-size: clamp(4rem, 18vw, 9rem); line-height: 1; letter-spacing: -0.04em; color: #72aee6; }
  p { margin: 0 0 28px; color: #a7aaad; font-size: 18px; }
  a {
    display: inline-block; padding: 14px 24px;
    background: #2271b1; color: #fff; text-decoration: none;
    border-radius: 4px; font-weight: 700; box-shadow: 0 2px 0 #1a5a8f;
  }
  a:hover { background: #1a5a8f; }
</style>
</head>
<body>
<main>
  <h1>404</h1>
  <p>This page doesn't exist. Maybe the link is broken or the page was moved.</p>
  <a href="./">Back to home →</a>
</main>
</body>
</html>`
);

// 6. .nojekyll
await writeFile(`${OUT}/.nojekyll`, "");

console.log("✔ docs/ готов к деплою");