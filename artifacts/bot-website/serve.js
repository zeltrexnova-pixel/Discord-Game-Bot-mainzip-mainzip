import { createServer } from "http";
import { readFile, stat, access } from "fs/promises";
import { join, extname } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { spawn } from "child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || "5173", 10);
const BASE_PATH = process.env.BASE_PATH || "/";
const DIST = join(__dirname, "dist", "public");

const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

let isReady = false;
let buildError = null;

function rebuild() {
  return new Promise((resolve, reject) => {
    console.log("[serve] Building...");
    const env = { ...process.env, PORT: String(PORT), BASE_PATH };
    const child = spawn(
      "pnpm",
      ["--filter", "@workspace/bot-website", "run", "build"],
      { cwd: __dirname, stdio: "inherit", env }
    );
    child.on("close", (code) => {
      if (code === 0) {
        console.log("[serve] Build complete. Ready.");
        resolve();
      } else {
        reject(new Error(`Build exited with code ${code}`));
      }
    });
    child.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  if (!isReady) {
    if (buildError) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Build failed: " + buildError.message);
      return;
    }
    res.writeHead(503, { "Content-Type": "text/html", "Retry-After": "5" });
    res.end(
      "<!DOCTYPE html><html><body style='font-family:sans-serif;text-align:center;padding:50px'>" +
      "<h2>جاري التحميل...</h2><p>Building application, please wait a moment.</p>" +
      "<script>setTimeout(()=>location.reload(),3000)</script></body></html>"
    );
    return;
  }

  let url = req.url || "/";
  if (url.includes("?")) url = url.split("?")[0];
  if (BASE_PATH !== "/" && url.startsWith(BASE_PATH)) {
    url = url.slice(BASE_PATH.length) || "/";
  }

  const filePath = join(DIST, url === "/" ? "index.html" : url);
  const ext = extname(filePath) || ".html";

  try {
    await access(filePath);
    const content = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(content);
  } catch {
    try {
      const index = await readFile(join(DIST, "index.html"));
      res.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-cache" });
      res.end(index);
    } catch {
      res.writeHead(404);
      res.end("Not found");
    }
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[serve] Server listening on http://0.0.0.0:${PORT}/`);
  rebuild()
    .then(() => { isReady = true; })
    .catch((err) => {
      console.error("[serve] Build failed:", err.message);
      buildError = err;
    });
});

server.on("error", (err) => {
  console.error("[serve] Server error:", err);
  process.exit(1);
});
