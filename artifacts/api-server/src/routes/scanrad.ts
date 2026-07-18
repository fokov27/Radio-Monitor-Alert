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
    const pump = async (): Promise<void> => {
      const { done, value } = await reader.read();
      if (done) { res.end(); return; }
      res.write(Buffer.from(value));
      return pump();
    };
    pump();
  } else {
    res.end();
  }
}

async function proxyAudio(url: string, req: Request, res: Response) {
  const fetchHeaders: Record<string, string> = {
    "User-Agent": "Mozilla/5.0",
    Accept: "audio/mpeg, audio/*, */*",
  };
  if (req.headers.range) {
    fetchHeaders["Range"] = req.headers.range as string;
  }
  const upstream = await fetch(url, { headers: fetchHeaders });
  const contentType = upstream.headers.get("content-type") ?? "audio/mpeg";
  res.status(upstream.status);
  res.set("Content-Type", contentType);
  res.set("Accept-Ranges", "bytes");
  const cl = upstream.headers.get("content-length");
  if (cl) res.set("Content-Length", cl);
  const cr = upstream.headers.get("content-range");
  if (cr) res.set("Content-Range", cr);
  // Allow the audio to be used cross-origin (web preview)
  res.set("Access-Control-Allow-Origin", "*");
  if (upstream.body) {
    const reader = upstream.body.getReader();
    req.on("close", () => reader.cancel());
    const pump = async (): Promise<void> => {
      if (res.destroyed) return;
      const { done, value } = await reader.read();
      if (done) { res.end(); return; }
      res.write(Buffer.from(value));
      return pump();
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

/**
 * Proxy /playback/{channel}/{timestamp} — the actual audio endpoint used by scanrad.io.
 * Returns audio/mpeg without authentication.
 */
router.get("/scanrad/playback/:channel/:timestamp", async (req: Request, res: Response) => {
  const { channel, timestamp } = req.params;
  const url = `${SCANRAD_BASE}/playback/${encodeURIComponent(channel)}/${encodeURIComponent(timestamp)}`;
  try {
    await proxyAudio(url, req, res);
  } catch (err) {
    req.log.error({ err }, "scanrad audio proxy error");
    res.status(502).json({ error: "Upstream error" });
  }
});

export default router;
