import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { sessionId, puzzle, privateKeyHex, wif, address } = req.body;

    const foundData = {
      sessionId,
      puzzle,
      privateKeyHex,
      wif,
      address,
      foundAt: Date.now(),
    };

    // حفظ في قائمة المفاتيح المكتشفة
    await redis.lpush("found_keys", JSON.stringify(foundData));

    // تحديث حالة الجلسة
    if (sessionId) {
      await redis.set(`session:${sessionId}`, {
        ...foundData,
        status: "found",
        updatedAt: Date.now(),
      });
      await redis.srem("active_sessions", sessionId);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
