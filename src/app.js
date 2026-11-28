import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import register from "./routes/public_routes/register.js";
import login from "./routes/public_routes/login.js";
import redirect from "./routes/public_routes/redirect.js";
import test from "./routes/protected_routes/test.js";
import links from "./routes/protected_routes/create_slug.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set("trust proxy", true);
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use("/register", register);
app.use("/login", login);
app.use("/test", test);
app.use("/url", links);
app.use("/", redirect); // must stay last: it catches /:slug

export default app;
