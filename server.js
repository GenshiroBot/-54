import express from "express";
import path from "path";
import {
  fileURLToPath
} from "url";
import "dotenv/config";

const app = express();

const ok = (res, data = {}) => res.json({
  ok: true, ...data
});
const bad = (res, msg = "Bad Request", code = 400) => res.status(code).json({ ok: false, error: msg })

const CF_API = "https://api.cloudflare.com/client/v4";
const TOKEN = process.env.CF_API_TOKEN;
const ZONE_ID = process.env.CF_ZONE_ID;
const ZONE_NAME = process.env.CF_ZONE_NAME;
const PORT = Number(process.env.PORT || 3000);

if (!TOKEN || !ZONE_NAME || !ZONE_ID) {
  console.log("❌ env belum lengkap")
}

app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, "public")));

// function

function isValidLabel(label) {
  if (typeof label !== "string") return false
  const s = label.trim().toLowerCase();
  if (s.length < 1 || s.length > 63) return false;
  if (s.startsWith("-") || s.endsWith("-")) return false;
  return /^[a-z0-9-]+$/.test(s);
}

async function cfFetch (endpoint, option = {}) {
  const r = await fetch(`${CF_API}${endpoint}`, {
    ...options,
    headers: {
      "Authorization": `Bearer ${TOKEN}`,
      "Content-Type": "application/json", ...(options.headers || {})
    },
  });
  
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data?.success === false) {
    const msg = data?.errors?.[0]?.message || data?.messages?.[0] || `cloudflare error (${r.status})`;
    const err = new Error(msg);
    err.status = r.status;
    err.cf = data;
    throw err;
  }
  return data;
}

// api create dns record

app.post("/api/dns/create", async (req, res) => {
  try {
    const label = String(req.body?.subdomain || "").trim().toLowerCase();
    const type = String(req.body?.type || "A").trim().toUpperCase();
    const content = String(req.body?.content || "").trim();
    const proxied = Boolean(req.body?.proxied ?? false);
    
    if (!isValidLabel(label)) return bad(res, "subdomain tidak valid. gunakan a-z 0-9 dan '-' tanpa spasi");
    if (!["A", "CNAME"].includes(type)) return bad(res, "type hanya boleh A atau CNAME");
    if (!content) return bad(res, "content wajib di isi (IP untuk A, target untuk CNAME)");
    
    const name = `${label}.${ZONE_NAME}`;
    
    // CREATE RECORD
    
    const body = { type, name, content, proxied, ttl: 1 };
    const out = await cfFetch(`/zones/${ZONE_ID}/dns_records`, {
      method: "POST",
      bodoy: JSON.stringify(body),
    });
    
    return ok(res, {
      created: {
        id: out.result.id,
        type: out.result.type,
        name: out.result.name,
        content: out.result.content,
        proxied: out.result.proxied,
      }
    });
  } catch (e) {
    return bad(res, e.message || "gagal membuat record", 400);
  }
})

app.listen(PORT, () => {
  console.log(`server online: https://localhost:${PORT}`);
});