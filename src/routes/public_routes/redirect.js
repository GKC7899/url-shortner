import express from "express";
import url from "../../model/url.js";

const router = express.Router();

router.get("/favicon.ico", (req, res) => res.status(204).end());

function deviceType(ua = "") {
  if (/bot|crawl|spider/i.test(ua)) return "bot";
  if (/tablet|ipad/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
}

router.get("/:slug", async (req, res) => {
  try {
    const lurl = await url.findOne({ slug: req.params.slug });
    if (!lurl) return res.status(404).send("No such short URL");

    const ua = req.headers["user-agent"] || "";
    // atomic push so concurrent clicks don't clobber each other
    await url.updateOne(
      { _id: lurl._id },
      {
        $push: {
          analytics: {
            ip: req.ip,
            userAgent: ua,
            referrer: req.headers["referer"],
            deviceType: deviceType(ua),
          },
        },
      }
    );

    let longUrl = lurl.longurl;
    if (!/^https?:\/\//i.test(longUrl)) longUrl = "http://" + longUrl;
    return res.redirect(302, longUrl);
  } catch (error) {
    console.error("redirect failed", error);
    return res.status(500).send("Server error");
  }
});

export default router;
