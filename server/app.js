import express from "express";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { rows } from "./db.js";
import { check, field, orderValues, present } from "./orders.js";
const derive = promisify(scrypt);
const random = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");
export const app = express();
app.disable("x-powered-by");
if (process.env.RENDER) app.set("trust proxy", 1);
app.use(express.static("dist"));
const api = express.Router();
app.use("/api", api);
api.use(
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (process.env.FRONTEND_ORIGIN)
      res.set("Access-Control-Allow-Origin", process.env.FRONTEND_ORIGIN);
    res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PATCH, DELETE, OPTIONS",
    );
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  },
  express.json({ limit: "64kb" }),
);
api.get("/health", async (req, res) => {
  await rows("SELECT 1");
  res.json({ ok: true });
});
api.use(
  ["/login", "/signup"],
  rateLimit({
    windowMs: 600000,
    limit: 30,
    message: { error: "Too many attempts. Try again later." },
  }),
);
api.post(["/signup", "/login"], async (req, res) => {
  const email = field(req.body?.email, 254, 3).toLowerCase();
  const password = req.body?.password;
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email");
  check(
    typeof password === "string" &&
      password.length >= 8 &&
      password.length <= 128,
    "Use 8–128 password characters",
  );
  let user;
  if (req.path === "/signup") {
    const salt = random();
    const hash =
      salt + ":" + (await derive(password, salt, 64)).toString("hex");
    [user] = await rows(
      "INSERT INTO users(email,password_hash) VALUES($1,$2) RETURNING id,email,role",
      [email, hash],
    );
  } else {
    [user] = await rows("SELECT * FROM users WHERE email=$1", [email]);
    const [salt, hash] = user ? user.password_hash.split(":") : [random(), ""];
    const key = await derive(password, salt, 64);
    check(
      user && timingSafeEqual(key, Buffer.from(hash, "hex")),
      "Incorrect email or password",
      401,
    );
    delete user.password_hash;
  }
  const token = random();
  await rows("DELETE FROM sessions WHERE expires_at<=now()");
  await rows("INSERT INTO sessions VALUES($1,$2,now()+interval '12 hours')", [
    digest(token),
    user.id,
  ]);
  res.json({ token, user });
});
api.use(async (req, res, next) => {
  const token = req.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  check(token, "Sign in first", 401);
  req.hash = digest(token);
  [req.user] = await rows(
    "SELECT u.id,u.email,u.role FROM users u JOIN sessions s ON u.id=s.user_id WHERE token_hash=$1 AND expires_at>now()",
    [req.hash],
  );
  check(req.user, "Session expired. Sign in again.", 401);
  next();
});
api.get("/me", (req, res) => res.json(req.user));
api.post("/logout", async (req, res) => {
  await rows("DELETE FROM sessions WHERE token_hash=$1", [req.hash]);
  res.json({ ok: true });
});
api.post("/orders", async (req, res) => {
  const [order] = await rows(
    `INSERT INTO orders(user_id,mode,name,phone,address,apartment,notes,items,subtotal_cents,fee_cents)
VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    orderValues(req.user, req.body || {}),
  );
  res.status(201).json(present(order));
});
api.get("/orders", async (req, res) => {
  const list =
    req.user.role === "admin"
      ? await rows("SELECT * FROM orders ORDER BY id DESC")
      : await rows("SELECT * FROM orders WHERE user_id=$1 ORDER BY id DESC", [
          req.user.id,
        ]);
  res.json(list.map(present));
});
api.param("id", (req, res, next, id) => {
  check(
    /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647,
    "Invalid order number",
  );
  next();
});
api.patch("/orders/:id", async (req, res) => {
  check(req.user.role === "admin", "Admin access required", 403);
  const stage = req.body?.stage;
  check(Number.isInteger(stage) && stage >= 1 && stage <= 3, "Invalid stage");
  const [order] = await rows(
    "UPDATE orders SET stage=$1 WHERE id=$2 AND stage=$3 RETURNING *",
    [stage, req.params.id, stage - 1],
  );
  check(order, "Refresh orders and check the current stage", 409);
  res.json(present(order));
});
api.delete("/orders/:id", async (req, res) => {
  const [removed] = await rows(
    "DELETE FROM orders WHERE id=$1 AND (user_id=$2 OR $3) AND stage=0 RETURNING id",
    [req.params.id, req.user.id, req.user.role === "admin"],
  );
  check(removed, "Order unavailable or already in preparation", 404);
  res.json(removed);
});
api.use((req, res) => res.status(404).json({ error: "Unknown endpoint" }));
api.use((err, req, res, next) => {
  if (err.code === "23505")
    return res.status(409).json({ error: "Email already registered" });
  if (err.status >= 400 && err.status < 500)
    return res
      .status(err.status)
      .json({ error: err.publicMessage || "Invalid or oversized request" });
  console.error(err.code || err.name);
  res.status(500).json({ error: "Unable to process request" });
});
