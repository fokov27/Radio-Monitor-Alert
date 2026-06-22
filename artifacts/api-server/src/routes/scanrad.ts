import { Router } from "express";
import type { Request, Response } from "express";

const router = Router();
const SCANRAD_BASE = "https://scanrad.io";

async function proxyGet(url: string, res: Response) {
  const upstream = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "application/json, */*",
    },
  });
  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
  res.status(upstream.status);
  res.set("Content-Type", contentType);
  if (upstream.body) {
    const reader = upstream.body.getReader();
    const pump = async () => {
      const { done, value } = await reader.read();
      if (done) { res.end(); return; }
      res.write(Buffer.from(value));
      pump();
    };
    pump();
  } else {
    res.end();
  }
}

router.get("/scanrad/channellist", async (req: Request, res: Response) => {
  try {
    await proxyGet(`${SCANRAD_BASE}/channellist`, res);
  } catch (err) {
    req.log.error({ err }, "scanrad proxy error");
    res.status(502).json({ error: "Upstream error" });
  }
});

router.get("/scanrad/decodeindex/:channel", async (req: Request, res: Response) => {
  const { channel } = req.params;
  const qs = new URLSearchParams(req.query as Record<string, string>).toString();
  const url = `${SCANRAD_BASE}/decodeindex/${encodeURIComponent(channel)}${qs ? `?${qs}` : ""}`;
  try {
    await proxyGet(url, res);
  } catch (err) {
    req.log.error({ err }, "scanrad proxy error");
    res.status(502).json({ error: "Upstream error" });
  }
});

export default router;
