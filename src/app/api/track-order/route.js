import { NextResponse } from "next/server";
import { accountApi } from "@/lib/wp/commerce";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Guest order lookup by order number + billing email, answered by WooCommerce
 * through NVM Headless Core /track-order (port of Voltera's route). A wrong pair
 * and a missing order give the same answer, so the form cannot be used to
 * discover orders. Locally the bridge emulator answers (no orders exist there).
 */

const noStore = { "Cache-Control": "private, no-store" };

const STEP_BY_STATUS = {
  pending: "placed",
  "on-hold": "placed",
  failed: "placed",
  processing: "packed",
  completed: "shipped",
  shipped: "shipped",
};

export async function POST(request) {
  const limit = rateLimit(`track-order:${clientKey(request)}`, { max: 10, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  let body = {};
  try {
    body = await request.json();
  } catch {
    /* handled below */
  }

  const orderNumber = String(body.order_number ?? "").trim().replace(/^#/, "").slice(0, 20);
  const email = String(body.email ?? "").trim().slice(0, 254);
  if (!/^\d+$/.test(orderNumber) || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter your order number (digits only) and billing email." },
      { status: 400, headers: noStore },
    );
  }

  try {
    const { order } = await accountApi("/track-order", { order_number: orderNumber, email });
    return NextResponse.json(
      {
        order: {
          number: order.number ?? order.id,
          date: order.date,
          status: order.status,
          statusLabel: order.status_label || order.status,
          step:
            STEP_BY_STATUS[order.status] ||
            (order.status === "cancelled" || order.status === "refunded" ? null : "placed"),
          total: Number(order.total) || 0,
          currency: order.currency || "USD",
          items: (order.items || []).map((item) => ({ name: item.name, qty: item.quantity })),
        },
      },
      { headers: noStore },
    );
  } catch (error) {
    if (error?.status === 404 || error?.status === 400) {
      return NextResponse.json({ error: "not_found" }, { status: 404, headers: noStore });
    }
    if (error?.status === 429) {
      return NextResponse.json(
        { error: "Too many attempts. Wait a few minutes and try again." },
        { status: 429, headers: noStore },
      );
    }
    return NextResponse.json(
      { error: "Order lookup is temporarily unavailable. Please try again shortly." },
      { status: 503, headers: noStore },
    );
  }
}
