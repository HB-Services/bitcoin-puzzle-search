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
    const sessionIds = await redis.smembers("active_sessions") || [];
    const sessions = [];

    for (const id of sessionIds) {
      const data = await redis.get(`session:${id}`);
      if (data) sessions.push(data);
    }

    // ترتيب حسب آخر تحديث
    sessions.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    return res.status(200).json(sessions);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
