import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { user } from "../../model/user.js";
const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Username and password are required" });
    }
    const existing = await user.findOne({ username });
    const ok = existing && (await bcrypt.compare(password, existing.password));
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });
    const token = jwt.sign({ username }, process.env.JWT_KEY, { expiresIn: "1h" });
    return res.status(200).json({ token, username });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
