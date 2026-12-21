import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    // نجلب آخر 50 مفتاح مكتشف
    const list = await redis.lrange("found_keys", 0, 49);
    const found = list.map(item => {
      try { return JSON.parse(item); } 
      catch { return null; }
    }).filter(Boolean);

    return res.status(200).json(found);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
