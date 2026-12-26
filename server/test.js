import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
delete process.env.DATABASE_URL;
delete process.env.PROMOTE_EMAIL;
delete process.env.RENDER;
process.env.NODE_ENV = "test";
process.env.EMBER_MEMORY = "1";
const { app } = await import("./app.js");
const { db, rows } = await import("./db.js");
test("customer and kitchen order lifecycle", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await db.close();
  });
  async function request(path, method, status, token, data) {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(data),
      },
    );
    const result = await response.json();
    assert.equal(response.status, status, JSON.stringify(result));
    return result;
  }
  const login = {
    email: "test@example.test",
    password: "Example123",
    role: "admin",
  };
  const a = await request("signup", "POST", 200, null, login);
  assert.equal(a.user.role, "customer");
  await request("signup", "POST", 409, null, login);
  await request("login", "POST", 401, null, {
    ...login,
    password: "incorrect",
  });
  const { token } = await request("login", "POST", 200, null, login);
  const b = await request("signup", "POST", 200, null, {
    ...login,
    email: "second@example.test",
  });
  const item = {
    id: "smash",
    qty: 2,
    choices: { Bread: "Brioche bun", Sauce: "Ember sauce" },
    extras: ["Extra beef patty"],
    removals: [],
    unitPrice: 0,
  };
  const data = {
    name: "Demo",
    mode: "Pickup",
    phone: "00000000",
    items: [item],
  };
  await request("orders", "GET", 401);
  await request("orders", "POST", 400, token, { ...data, mode: "Delivery" });
  await request("orders", "POST", 400, token, {
    ...data,
    items: [{ ...item, qty: -1 }],
  });
  const order = await request("orders", "POST", 201, token, data);
  assert.equal(order.total, 36);
  const path = "orders/" + order.id;
  assert.deepEqual(await request("orders", "GET", 200, b.token), []);
  await request(path, "DELETE", 404, b.token);
  await request(path, "PATCH", 403, token, { stage: 1 });
  await rows("UPDATE users SET role='admin' WHERE id=$1", [b.user.id]);
  await request(path, "PATCH", 409, b.token, { stage: 2 });
  await request(path, "PATCH", 200, b.token, { stage: 1 });
  assert.equal((await request("orders", "GET", 200, token))[0].stage, 1);
  await request(path, "DELETE", 404, token);
  const second = await request("orders", "POST", 201, token, data);
  await request("orders/" + second.id, "DELETE", 200, token);
  await request("logout", "POST", 200, token);
  await request("me", "GET", 401, token);
});
