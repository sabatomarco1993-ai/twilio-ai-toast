import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import bodyParser from "body-parser";

dotenv.config();
const app = express();
app.use(cors());
app.use(bodyParser.json());

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

// Example in-memory menu mapping (replace with your Toast menu GUIDs)
const MENU_MAP = {
  "margherita pizza": { guid: "ITEM_GUID_MARGHERITA", price: 10.0 },
  "pepperoni pizza":  { guid: "ITEM_GUID_PEPPERONI",  price: 12.0 },
  "coke":             { guid: "ITEM_GUID_COKE",       price: 3.0  },
  "water":            { guid: "ITEM_GUID_WATER",      price: 2.0  }
};

/**
 * Very simple parser for demo purposes.
 * Replace this with a call to your preferred LLM or NLU for production.
 */
function naiveParser(transcript = "") {
  const t = transcript.toLowerCase();
  const items = [];
  if (t.includes("margherita")) items.push({ name: "margherita pizza", qty: 1 });
  if (t.includes("pepperoni"))  items.push({ name: "pepperoni pizza", qty: 1 });
  if (t.includes("coke"))       items.push({ name: "coke", qty: 1 });
  if (t.includes("water"))      items.push({ name: "water", qty: 1 });
  const type = t.includes("delivery") ? "delivery" : "pickup";
  return { items: items.length ? items : [{ name: "margherita pizza", qty: 1 }], type, notes: "", time: "ASAP" };
}

function mapToToast(items) {
  const toastItems = [];
  let total = 0;
  const readback = [];
  for (const it of items) {
    const meta = MENU_MAP[it.name.toLowerCase()];
    if (!meta) return { ok: false, clarify: `I can't find "${it.name}" in the menu.` };
    toastItems.push({ menuItemGuid: meta.guid, quantity: it.qty });
    total += (meta.price || 0) * it.qty;
    readback.push(`${it.qty} ${it.name}`);
  }
  return { ok: true, toastItems, total: total.toFixed(2), readback: readback.join(", ") };
}

async function sendOrderToToast({ toastItems, type, notes }) {
  // Replace with the real Toast endpoint. This is a placeholder.
  const TOAST_URL = process.env.TOAST_BASE_URL || "https://example-toast-endpoint.mock";
  const url = `${TOAST_URL}/orders/create`;
  const payload = {
    restaurantGuid: process.env.TOAST_RESTAURANT_GUID || "RESTAURANT_GUID_PLACEHOLDER",
    order: {
      orderType: type === "delivery" ? "Delivery" : "TakeOut",
      items: toastItems,
      notes: notes || ""
    }
  };
  // If you don't have Toast yet, return a mocked response.
  if (TOAST_URL.includes("example-toast-endpoint.mock")) {
    return { orderGuid: "ORDER123", eta: 15 };
  }
  const res = await axios.post(url, payload, {
    headers: {
      Authorization: `Bearer ${process.env.TOAST_API_KEY}`,
      "Content-Type": "application/json"
    },
    timeout: 15000
  });
  return { orderGuid: res?.data?.orderGuid || "ORDER123", eta: res?.data?.etaMinutes ?? 15 };
}

// Main webhook for Twilio Studio
app.post("/api/voice/order", async (req, res) => {
  try {
    const { transcript = "", restaurantId = "DEFAULT", caller = "" } = req.body || {};
    const parsed = naiveParser(transcript);
    const mapped = mapToToast(parsed.items);
    if (!mapped.ok) {
      return res.json({ orderStatus: "NEED_CLARIFICATION", clarify: mapped.clarify });
    }
    const toast = await sendOrderToToast({
      toastItems: mapped.toastItems,
      type: parsed.type,
      notes: parsed.notes
    });
    return res.json({
      orderStatus: "CONFIRMED",
      readback: `Great, ${mapped.readback} for ${parsed.type}`,
      total: mapped.total,
      eta: toast.eta
    });
  } catch (e) {
    console.error(e);
    return res.json({ orderStatus: "ERROR", message: "Technical issue, please try again shortly." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Twilio AI Toast bridge listening on :${PORT}`));
