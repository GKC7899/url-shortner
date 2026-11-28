import express from "express";
import authenticate from "../../authenticate.js";
const router = express.Router();

router.get("/", authenticate, (req, res) => res.send("jwt successful"));

export default router;
