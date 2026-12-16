import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import worker from "./rooms.mjs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_rooms.sql", "utf8"));
export const DB = {
  prepare(q) {
    return {
      bind(...a) {
        let stmt = db.prepare(q);
        return {
          first: async () => stmt.get(...a),
          run: async () => ({ meta: stmt.run(...a) }),
        };
      },
    };
  },
};
if (process.argv[1]?.endsWith("serve-online.mjs"))
  createServer(async (req, res) => {
    try {
      if (req.url === "/api/room") {
        let body = "";
        for await (let c of req) body += c;
        let r = await worker.fetch(
          new Request("http://localhost/api/room", {
            method: "POST",
            headers: req.headers,
            body,
          }),
          { DB },
        );
        res.writeHead(r.status, { "content-type": "application/json" });
        res.end(await r.text());
        return;
      }
      let f = req.url === "/" ? "index.html" : req.url.slice(1);
      if (!/^(audio\/([a-z]+\/)?)?[a-zA-Z0-9_.-]+$/.test(f)) throw Error();
      let data = readFileSync("dist/client/"+f);
      res.setHeader(
        "Content-Type",
        {
          ".js": "text/javascript",
          ".html": "text/html",
          ".css": "text/css",
          ".mp3": "audio/mpeg",
          ".webp": "image/webp",
          ".wav": "audio/wav",
        }[extname(f)] || "application/octet-stream",
      );
      res.end(data);
    } catch (e) {
      res.writeHead(404);
      res.end();
    }
  }).listen(5191, "127.0.0.1");

