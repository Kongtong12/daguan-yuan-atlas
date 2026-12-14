import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
const types = {
  ".r8": "application/octet-stream",
  ".ogg": "audio/ogg",
  ".webm": "video/webm",
  ".webp": "image/webp",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".txt": "text/plain",
};
const root = resolve("dist");
export function serve(port = 4319) {
  const server = http.createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(req.url.split("?")[0]);
      const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
      if (
        !file.startsWith(root + sep) ||
        !types[extname(file)] ||
        !["GET", "HEAD"].includes(req.method)
      )
        throw Error();
      const buffer = await readFile(file);
      const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = range ? Number(range[1]) : 0,
        end = range?.[2]
          ? Math.min(Number(range[2]), buffer.length - 1)
          : buffer.length - 1;
      if (start > end) {
        res.writeHead(416, { "Content-Range": "bytes */" + buffer.length });
        res.end();
        return;
      }
      res.writeHead(range ? 206 : 200, {
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        ...(range
          ? { "Content-Range": `bytes ${start}-${end}/${buffer.length}` }
          : {}),
        "Content-Type": types[extname(file)],
        "Cache-Control": "no-cache",
      });
      res.end(buffer.subarray(start, end + 1));
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  server.listen(port, "127.0.0.1", () =>
    console.log("大观园 http://127.0.0.1:" + server.address().port + "/"),
  );
  return server;
}
if (pathToFileURL(process.argv[1]).href === import.meta.url)
  serve(Number(process.env.PORT) || 4319);
