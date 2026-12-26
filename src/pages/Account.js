import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { money } from "../data/menu.js";
import Tracking from "./Tracking.js";
const h = React.createElement;
export default function Account({ tracking, checkout }) {
  const [user, setUser] = useState(null),
    [orders, setOrders] = useState([]),
    [signup, setSignup] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!!sessionStorage.getItem("ember-token"));
  const admin = user?.role === "admin";
  async function run(task) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(e.message);
      if (!sessionStorage.getItem("ember-token")) {
        setUser(null);
        setOrders([]);
      }
    } finally {
      setBusy(false);
      setLoading(false);
    }
  }
  async function refresh() {
    setOrders(await api("orders"));
  }
  useEffect(() => {
    if (loading)
      run(async () => {
        setUser(await api("me"));
        await refresh();
      });
  }, []);
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (!document.hidden && !busy) run(refresh);
    }, 15000);
    return () => clearInterval(timer);
  }, [user, busy]);
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    run(async () => {
      const result = await api(signup ? "signup" : "login", "POST", data);
      sessionStorage.setItem("ember-token", result.token);
      if (checkout) {
        if (location.hash === "#checkout") location.reload();
        else location.hash = "checkout";
        return;
      }
      setUser(result.user);
      await refresh();
    });
  }
  const button = (label, action, style = "outline-btn") =>
    h(
      "button",
      {
        type: "button",
        className: style,
        disabled: busy,
        onClick: () => run(action),
      },
      label,
    );
  if (loading)
    return h("section", { className: "section" }, "Loading account…");
  const current = orders.find((o) => o.user_id === user?.id);
  if (tracking && current && !error) return h(Tracking, { order: current });
  return h(
    "section",
    { className: "section account" },
    h(
      "span",
      { className: "eyebrow" },
      admin
        ? "Kitchen dashboard"
        : user
          ? "Customer dashboard"
          : "Ember account",
    ),
    h(
      "h1",
      { className: "editorial-title" },
      user
        ? admin
          ? "Kitchen orders"
          : "My orders"
        : signup
          ? "Create account"
          : "Welcome back",
    ),
    error && h("p", { role: "alert" }, error),
    !user
      ? h(
          "form",
          { onSubmit: submit },
          h(
            "p",
            null,
            checkout
              ? "Sign in to finish checkout. Your bag is saved."
              : "Save your orders and follow their progress.",
          ),
          h(
            "label",
            null,
            "Email",
            h("input", {
              name: "email",
              type: "email",
              autoComplete: "email",
              required: true,
              maxLength: 254,
            }),
          ),
          h(
            "label",
            null,
            "Password",
            h("input", {
              name: "password",
              type: "password",
              autoComplete: signup ? "new-password" : "current-password",
              placeholder: "At least 8 characters",
              minLength: 8,
              maxLength: 128,
              required: true,
            }),
          ),
          h(
            "button",
            { className: "primary-btn", disabled: busy },
            signup ? "Sign up" : "Sign in",
          ),
          button(
            signup ? "Already registered? Sign in" : "Create account",
            () => setSignup(!signup),
            "toggle-account",
          ),
        )
      : h(
          React.Fragment,
          null,
          h(
            "div",
            { className: "account-row" },
            h("strong", null, user.email),
            button("Refresh", refresh),
            button("Sign out", async () => {
              await api("logout", "POST");
              sessionStorage.removeItem("ember-token");
              setUser(null);
              setOrders([]);
              location.hash = "account";
            }),
          ),
          !orders.length &&
            h(
              "p",
              null,
              "No orders yet. ",
              h("a", { href: "#menu" }, "Explore the menu"),
            ),
          orders.map((o) => {
            const stages = [
              "Confirmed",
              "Preparing",
              o.mode === "Pickup" ? "Ready to collect" : "On the way",
              o.mode === "Pickup" ? "Collected" : "Delivered",
            ];
            return h(
              "article",
              { className: "ticket", key: o.id },
              h(
                "div",
                { className: "account-row" },
                h("h2", null, "#" + o.id + " · " + o.mode),
                h("span", { className: "status" }, stages[o.stage]),
                h("h2", null, money(o.total)),
              ),
              h(
                "p",
                null,
                new Date(o.created_at).toLocaleString() +
                  " • " +
                  [o.name, o.phone, o.address, o.apartment]
                    .filter(Boolean)
                    .join(" · "),
              ),
              o.items.map((i) =>
                h(
                  "div",
                  { key: i.key, className: "line-item" },
                  h("b", null, i.qty + " × " + i.name),
                  h("span", null, i.option),
                ),
              ),
              o.notes && h("p", null, "Notes: " + o.notes),
              h(
                "div",
                { className: "account-row" },
                admin &&
                  o.stage < 3 &&
                  button(
                    "Mark " + stages[o.stage + 1],
                    async () => {
                      await api("orders/" + o.id, "PATCH", {
                        stage: o.stage + 1,
                      });
                      await refresh();
                    },
                    "primary-btn",
                  ),
                o.stage === 0 &&
                  button("Cancel order", async () => {
                    if (confirm("Cancel order #" + o.id + "?")) {
                      await api("orders/" + o.id, "DELETE");
                      await refresh();
                    }
                  }),
                o === current &&
                  h("a", { href: "#tracking" }, "Track latest order →"),
              ),
            );
          }),
        ),
  );
}
