import express from "express";
import url from "../../model/url.js";
import user from "../../model/user.js";
import authenticate from "../../authenticate.js";

const router = express.Router();
router.use(authenticate);

// slugs that would clash with app routes / static files
const RESERVED = ["register", "login", "url", "test", "favicon.ico", "index.html", "app.js", "style.css"];
const SLUG_RE = /^[A-Za-z0-9_-]{1,40}$/;

function normalizeUrl(input) {
  try {
    let value = String(input).trim();
    if (!/^https?:\/\//i.test(value)) value = "https://" + value;
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol) || !u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

async function currentUser(req) {
  return user.findOne({ username: req.user.username });
}

// create
router.post("/", async (req, res) => {
  try {
    const { longurl, slug } = req.body || {};
    if (!longurl || !slug) return res.status(400).json({ error: "Both longurl and slug are required" });
    if (!SLUG_RE.test(slug)) {
      return res.status(400).json({ error: "Slug may only contain letters, numbers, - and _ (max 40)" });
    }
    if (RESERVED.includes(slug.toLowerCase())) return res.status(400).json({ error: "That slug is reserved" });
    const clean = normalizeUrl(longurl);
    if (!clean) return res.status(400).json({ error: "Invalid URL" });

    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: "User not found" });

    await url.create({ longurl: clean, slug, userid: me._id });
    return res.status(201).json({ message: "Slug added", slug, longurl: clean });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "Slug is already used" });
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});

// list my links with click counts
router.get("/", async (req, res) => {
  try {
    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: "User not found" });
    const docs = await url.find({ userid: me._id }).sort({ createdAt: -1 });
    return res.json(
      docs.map((d) => ({
        slug: d.slug,
        longurl: d.longurl,
        createdAt: d.createdAt,
        clicks: d.analytics.length,
      }))
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});

// analytics for one link
router.get("/:slug/analytics", async (req, res) => {
  try {
    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: "User not found" });
    const d = await url.findOne({ slug: req.params.slug, userid: me._id });
    if (!d) return res.status(404).json({ error: "Not found" });

    const byDevice = {};
    const byDay = {};
    for (const a of d.analytics) {
      byDevice[a.deviceType || "unknown"] = (byDevice[a.deviceType || "unknown"] || 0) + 1;
      const day = a.timestamp.toISOString().slice(0, 10);
      byDay[day] = (byDay[day] || 0) + 1;
    }
    return res.json({
      slug: d.slug,
      longurl: d.longurl,
      clicks: d.analytics.length,
      byDevice,
      byDay,
      recent: d.analytics.slice(-10).reverse().map((a) => ({
        timestamp: a.timestamp,
        deviceType: a.deviceType,
        referrer: a.referrer || null,
        ip: a.ip,
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});

// delete
router.delete("/:slug", async (req, res) => {
  try {
    const me = await currentUser(req);
    if (!me) return res.status(401).json({ error: "User not found" });
    const r = await url.deleteOne({ slug: req.params.slug, userid: me._id });
    if (!r.deletedCount) return res.status(404).json({ error: "Not found" });
    return res.json({ message: "Deleted" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
