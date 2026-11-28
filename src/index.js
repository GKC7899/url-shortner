import dotenv from "dotenv";
import mongoose from "mongoose";
dotenv.config();
import app from "./app.js";

if (!process.env.MONGO_URL || !process.env.JWT_KEY) {
  console.error("Missing MONGO_URL or JWT_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const port = process.env.PORT || 8080;

mongoose
  .connect(process.env.MONGO_URL)
  .then(() => {
    console.log("connected to mongo");
    app.listen(port, () => console.log(`listening on http://localhost:${port}`));
  })
  .catch((err) => {
    console.error("connection failed", err.message);
    process.exit(1);
  });
