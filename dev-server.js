// Local testing only: serves the website and the /api functions. Run:  node dev-server.js
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { POST as createOrder } from "./api/create-order.js";
import { POST as verifyPayment } from "./api/verify-payment.js";
import { POST as bookingEmail } from "./api/booking-email.js";
import { GET as seats } from "./api/seats.js";

if (existsSync(new URL(".env", import.meta.url))) process.loadEnvFile(new URL(".env", import.meta.url));

const api = { "/api/create-order": createOrder, "/api/verify-payment": verifyPayment, "/api/booking-email": bookingEmail };
const pages = ["index", "terms", "privacy", "refund", "contact"];
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/api/seats") {
    const out = await seats();
    res.writeHead(out.status, Object.fromEntries(out.headers));
    return res.end(await out.text());
  }
  if (api[path]) {
    if (req.method !== "POST") return res.writeHead(405).end();
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > 10000) return res.writeHead(413).end(); chunks.push(c); }
    const out = await api[path](new Request("http://localhost" + path, { method: "POST", body: Buffer.concat(chunks) }));
    res.writeHead(out.status, Object.fromEntries(out.headers));
    return res.end(await out.text());
  }
  const name = path === "/" ? "index" : path.slice(1).replace(/\.html$/, "");
  if (!pages.includes(name)) return res.writeHead(404).end("Not found");
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(await readFile(new URL(name + ".html", import.meta.url)));
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
