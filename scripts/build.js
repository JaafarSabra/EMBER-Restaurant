import { build } from "esbuild";

import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
const dev = process.argv.includes("--serve");
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("public", "dist", { recursive: true });
const html = (await readFile("index.html", "utf8"))
  .replace("/src/main.js", "./app.js")
  .replace(
    "</head>",
    '  <link rel="stylesheet" href="./app.css" />\n  </head>',
  );
await writeFile("dist/index.html", html);
const options = {
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/app.js",
  format: "esm",
  target: ["es2022"],
  minify: !dev,
  define: {
    API_BASE: JSON.stringify((process.env.API_BASE || "").replace(/\/$/, "")),
    "process.env.NODE_ENV": JSON.stringify(dev ? "development" : "production"),
  },
  logLevel: "info",
};
await build(options);
