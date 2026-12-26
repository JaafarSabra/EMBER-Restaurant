import { dish } from "../src/data/menu.js";
import { customization } from "../src/data/customization.js";
export function check(ok, message = "Invalid input", status = 400) {
  if (!ok)
    throw Object.assign(new Error(message), { status, publicMessage: message });
}
export function field(value = "", max = 250, min = 0) {
  check(
    typeof value === "string" &&
      value.trim().length >= min &&
      value.trim().length <= max,
    "Check the length of your input",
  );
  return value.trim();
}
function line(item, key) {
  const p = dish(item?.id);
  check(
    p && Number.isInteger(item.qty) && item.qty >= 1 && item.qty <= 99,
    "Invalid item or quantity",
  );
  const cfg = customization(p);
  const { choices, extras, removals } = item;
  check(
    choices &&
      [extras, removals].every(
        (a) => Array.isArray(a) && new Set(a).size === a.length,
      ),
    "Please remove older items and add them again",
  );
  const options = cfg.groups.map((g) =>
    g.options.find((o) => o.label === choices[g.name]),
  );
  options.push(
    ...extras.map((label) => cfg.extras.find((o) => o.label === label)),
  );
  check(
    options.every(Boolean) && removals.every((r) => cfg.removals.includes(r)),
    "Invalid customization",
  );
  const unitPrice = options.reduce((sum, o) => sum + o.price, p.price);
  const note = field(item.note);
  const option = [
    ...options.map((o) => o.label),
    ...removals,
    note && "Note: " + note,
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    key,
    id: p.id,
    name: p.name,
    image: p.image,
    option,
    qty: item.qty,
    unitPrice,
  };
}
export function orderValues(user, b) {
  check(["Pickup", "Delivery"].includes(b.mode), "Select pickup or delivery");
  check(
    Array.isArray(b.items) && b.items.length > 0 && b.items.length <= 50,
    "Use 1–50 bag lines",
  );
  const phone = field(b.phone, 20, 7);
  check(
    /^[+0-9() .-]+$/.test(phone) && phone.replace(/\D/g, "").length >= 7,
    "Enter a valid phone number",
  );
  const items = b.items.map(line);
  const delivery = b.mode === "Delivery";
  const cents = items.reduce(
    (sum, i) => sum + Math.round(i.unitPrice * 100) * i.qty,
    0,
  );
  return [
    user.id,
    b.mode,
    field(b.name, 80, 2),
    phone,
    delivery ? field(b.address, 250, 3) : "",
    delivery ? field(b.apartment, 100) : "",
    field(b.notes, 500),
    JSON.stringify(items),
    cents,
    delivery ? 300 : 0,
  ];
}
export function present(o) {
  const { subtotal_cents, fee_cents, ...data } = o;
  return {
    ...data,
    subtotal: subtotal_cents / 100,
    fee: fee_cents / 100,
    total: (subtotal_cents + fee_cents) / 100,
  };
}
