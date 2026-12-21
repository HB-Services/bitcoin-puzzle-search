import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    // GET ?sessionId=xxx  → جلب جلسة معينة
    // GET بدون باراميتر → لا يُستخدم هنا
    if (req.method === "GET") {
      const { sessionId } = req.query;
      if (!sessionId) return res.status(400).json({ error: "sessionId required" });
      const data = await redis.get(`session:${sessionId}`);
      return res.status(200).json(data || null);
    }

    // POST → إنشاء أو تحديث جلسة
    if (req.method === "POST") {
      const body = req.body;
      if (!body.sessionId) return res.status(400).json({ error: "sessionId required" });

      const key = `session:${body.sessionId}`;
      const data = {
        ...body,
        updatedAt: Date.now(),
      };
      await redis.set(key, data);

      // إضافة إلى قائمة الجلسات النشطة
      await redis.sadd("active_sessions", body.sessionId);

      return res.status(200).json({ success: true });
    }

    // DELETE → حذف جلسة
    if (req.method === "DELETE") {
      const { sessionId } = req.body;
      if (!sessionId) return res.status(400).json({ error: "sessionId required" });
      await redis.del(`session:${sessionId}`);
      await redis.srem("active_sessions", sessionId);
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
