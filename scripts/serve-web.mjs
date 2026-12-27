// Serves the exported showcase. Run `pnpm build:web` first.
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 4173);
const dist = fileURLToPath(new URL("../apps/showcase/dist", import.meta.url));

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".wasm": "application/wasm",
};

const root = await realpath(dist).catch(() => {
  console.error(`Nothing to serve at ${dist}. Run "pnpm build:web" first.`);
  process.exit(1);
});
const isInside = (path) => path === root || path.startsWith(root + sep);

/** The real file for a decoded path, or null when missing or outside dist. */
const findFile = async (pathname) => {
  const candidate = resolve(root, `.${pathname}`);
  if (!isInside(candidate)) return null;
  try {
    const path = await realpath(candidate); // follows symlinks
    if (!isInside(path)) return null;
    const info = await stat(path);
    return info.isFile() ? { path, size: info.size } : null;
  } catch {
    return null;
  }
};

const cacheControlFor = (pathname, extension) => {
  if (extension === ".html") return "no-store";
  if (pathname.startsWith("/_expo/static/"))
    return "public, max-age=31536000, immutable";
  return "no-cache";
};

const sendText = (response, status, text, headers = {}) => {
  response.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  response.end(text);
};

const handle = async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD")
    return sendText(response, 405, "Method not allowed", {
      Allow: "GET, HEAD",
    });

  let pathname;
  try {
    pathname = decodeURIComponent((request.url ?? "/").split(/[?#]/, 1)[0]);
  } catch {
    return sendText(response, 400, "Bad request");
  }
  const segments = pathname.split(/[/\\]/);
  if (
    !pathname.startsWith("/") ||
    pathname.includes("\0") ||
    segments.includes("..")
  )
    return sendText(response, 400, "Bad request");

  // A missing asset is a 404. A missing page is a client-side route.
  const file =
    (await findFile(pathname)) ??
    (extname(pathname) === "" ? await findFile("/index.html") : null);
  if (!file) return sendText(response, 404, "Not found");

  const extension = extname(file.path).toLowerCase();
  response.writeHead(200, {
    "Content-Type": mimeTypes[extension] ?? "application/octet-stream",
    "Content-Length": file.size,
    "Cache-Control": cacheControlFor(pathname, extension),
    "X-Content-Type-Options": "nosniff",
  });
  if (request.method === "HEAD") return response.end();
  createReadStream(file.path)
    .on("error", () => response.destroy())
    .pipe(response);
};

const server = createServer((request, response) => {
  handle(request, response).catch(() => {
    if (response.headersSent) response.destroy();
    else sendText(response, 500, "Server error");
  });
});

server.listen(port, host, () =>
  console.log(`pHouse UI showcase: http://${host}:${port}`),
);

for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
