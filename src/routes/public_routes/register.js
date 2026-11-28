import express from "express";
import bcrypt from "bcryptjs";
import { user } from "../../model/user.js";
const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Invalid input" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    const existing = await user.findOne({ username });
    if (existing) return res.status(409).json({ error: "Username already taken" });
    const hashed = await bcrypt.hash(password, 11);
    await user.create({ username, password: hashed });
    return res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: "Username already taken" });
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
