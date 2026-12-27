import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { normalizeBasePath } from "../src/lib/url";

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".pdf": "application/pdf",
  ".map": "application/json; charset=utf-8",
};

const rootArg = process.argv[2] ?? "dist";
const port = Number(process.argv[3] ?? "4174");
const basePath = normalizeBasePath(process.argv[4] ?? "/");
const siteRoot = resolve(process.cwd(), rootArg);
const baseWithoutTrailing = basePath === "/" ? "" : basePath.slice(0, -1);

const sendFile = (
  res: ServerResponse,
  filePath: string,
  statusCode: number,
  method: string,
): void => {
  const ext = extname(filePath).toLowerCase();
  res.writeHead(statusCode, {
    "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  if (method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
};

const serve404 = (res: ServerResponse, method: string): void => {
  const page = join(siteRoot, "404.html");
  if (existsSync(page)) sendFile(res, page, 404, method);
  else {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
  }
};

if (!existsSync(siteRoot)) {
  console.error(`[serve-static] Directory not found: ${siteRoot}`);
  process.exit(1);
}

const server = createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end();
    return;
  }
  const method = req.method;
  const rawUrl = req.url ?? "/";
  let parsed: URL;
  try {
    parsed = new URL(rawUrl, `http://${req.headers.host ?? "127.0.0.1"}`);
  } catch {
    serve404(res, method);
    return;
  }
  let pathname: string;
  try {
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    serve404(res, method);
    return;
  }

  if (basePath !== "/") {
    if (pathname === baseWithoutTrailing) {
      res.writeHead(301, { Location: `${basePath}${parsed.search}` });
      res.end();
      return;
    }
    if (!pathname.startsWith(basePath)) {
      serve404(res, method);
      return;
    }
    pathname = `/${pathname.slice(basePath.length)}`;
  }

  const normalizedPath = pathname.replace(/\/{2,}/g, "/");
  const candidate = resolve(siteRoot, `.${normalizedPath}`);
  const rootWithSep = `${siteRoot}${sep}`;
  if (candidate !== siteRoot && !candidate.startsWith(rootWithSep)) {
    serve404(res, method);
    return;
  }
  if (!existsSync(candidate)) {
    serve404(res, method);
    return;
  }
  const stats = statSync(candidate);
  if (stats.isDirectory()) {
    if (!normalizedPath.endsWith("/")) {
      res.writeHead(301, {
        Location: `${basePath === "/" ? "" : baseWithoutTrailing}${normalizedPath}/${parsed.search}`,
      });
      res.end();
      return;
    }
    const indexFile = join(candidate, "index.html");
    if (existsSync(indexFile)) {
      sendFile(res, indexFile, 200, method);
    } else {
      serve404(res, method);
    }
    return;
  }
  if (stats.isFile()) {
    sendFile(res, candidate, 200, method);
    return;
  }
  serve404(res, method);
});

server.listen(port, "127.0.0.1", () => {
  console.log(
    `[serve-static] Serving ${siteRoot} at http://127.0.0.1:${port}${basePath === "/" ? "/" : basePath}`,
  );
});

const shutdown = () => {
  server.close(() => process.exit(0));
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
