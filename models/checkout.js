const prisma = require("../lib/prisma");
const { Prisma } = require("@prisma/client"); // needed for Prisma.Decimal
const { calculatePricing } = require("../utils/discountUtils");
const { ensureCart } = require("../utils/cartUtils");
const {
  loadActiveProductTiers,
  loadActiveCartThresholds,
  loadCartLinesForPricing,
} = require("./discounts");
const {
  callPlaceOrdersProc,
  findRecentPackingOrder,
  getLatestOrderIdForMember,
  findNewPackingOrderSince,
  getOrderItems,
} = require("../utils/checkoutUtils");
const { handlePrismaError } = require("../utils/errors");
const D = (v) => new Prisma.Decimal(v);

/**
 * Loads minimal cart lines for pricing, including product price data.
 * @param {number} cartId
 * @returns {Promise<Array<{productId:number, quantity:any, product:{unitPrice:any, description?:string, country?:string}}>>}
 */
async function getCartLinesForCart(cartId) {
  try {
    return await loadCartLinesForPricing(cartId);
  } catch (err) {
    handlePrismaError(err, "checkout.getCartLinesForCart");
    throw err;
  }
}

/**
 * Persists a pricing snapshot on the order and order items.
 * Writes to snapshot columns defined in schema.prisma:
 * - saleOrder: subtotal, productDiscount, cartDiscount, discountTotal, total, discountBreakdown(Json)
 * - saleOrderItem: unitPriceAtOrder, lineSubtotal, lineDiscount
 * @param {number} orderId
 * @param {{ subtotal:any, productDiscount:any, cartDiscount:any, discountTotal:any, total:any }} pricing
 * @param {Array<{ id:number, unitPriceAtOrder:any, lineSubtotal:any, lineDiscount:any }>} itemSnapshots
 * @param {Array} breakdownJson
 * @returns {Promise<void>}
 */
async function persistPricingSnapshot(
  orderId,
  pricing,
  itemSnapshots,
  breakdownJson
) {
  await prisma.$transaction(async (tx) => {
    await tx.saleOrder.update({
      where: { id: Number(orderId) },
      data: {
        subtotal: pricing.subtotal,
        productDiscount: pricing.productDiscount,
        cartDiscount: pricing.cartDiscount,
        discountTotal: pricing.discountTotal,
        total: pricing.total,
        discountBreakdown: breakdownJson,
      },
    });

    for (const snap of itemSnapshots) {
      await tx.saleOrderItem.update({
        where: { id: Number(snap.id) },
        data: {
          unitPriceAtOrder: snap.unitPriceAtOrder,
          lineSubtotal: snap.lineSubtotal,
          lineDiscount: snap.lineDiscount,
        },
      });
    }
  });
}

/**
 * Places an order from the member's cart.
 * Steps:
 * 1) Ensure cart exists and load current cart lines
 * 2) Load active discount rules and recompute pricing
 * 3) Call stored procedure to place the order
 * 4) Locate the created order and build per-line pricing snapshots
 * 5) Persist the pricing snapshot (no-op for now)
 * @param {number} memberId
 * @returns {Promise<{ saleOrderId:number, message:string, summary: { subtotal:string, productDiscount:string, cartDiscount:string, discountTotal:string, total:string } }|{message:string}>}
 */
async function placeOrder(memberId) {
  try {
    const cart = await ensureCart(memberId);
    const lines = await getCartLinesForCart(cart.id);
    if (!lines || lines.length === 0) {
      const e = new Error("Cart is empty.");
      e.status = 400;
      throw e;
    }

    const itemsForCalc = lines.map((l) => ({
      productId: l.productId,
      unitPrice: l.product.unitPrice,
      quantity: l.quantity,
    }));

    const [tiers, thresholds] = await Promise.all([
      loadActiveProductTiers(),
      loadActiveCartThresholds(),
    ]);
    const prePricing = calculatePricing(itemsForCalc, tiers, thresholds);

    // Snapshot state to detect new order precisely
    const startedAt = new Date();
    const lastId = await getLatestOrderIdForMember(memberId);

    await callPlaceOrdersProc(memberId);

    // Only consider orders created after we started and with id > lastId
    const order =
      (await findNewPackingOrderSince(memberId, startedAt, lastId)) || null;
    if (!order) {
      return {
        message:
          "No items had sufficient stock. No order created; cart unchanged.",
      };
    }

    const orderItems = await getOrderItems(order.id);
    const unitMap = new Map(
      lines.map((l) => [l.productId, l.product.unitPrice])
    );

    if (!orderItems || orderItems.length === 0) {
      // Safety: if an empty order somehow exists, cleanup and bail
      await prisma.saleOrder.delete({ where: { id: Number(order.id) } });
      return {
        message:
          "No items had sufficient stock. No order created; cart unchanged.",
      };
    }

    const itemSnapshots = orderItems.map((oi) => {
      const unit = unitMap.get(oi.productId) ?? "0";
      const lineSubtotal = D(unit).mul(oi.quantity);
      const tiersForProduct = tiers
        .filter((t) => Number(t.productId) === oi.productId)
        .sort((a, b) => D(b.minQty).cmp(D(a.minQty)));
      const match = tiersForProduct.find((t) =>
        D(oi.quantity).greaterThanOrEqualTo(D(t.minQty))
      );
      const lineDiscount = match
        ? lineSubtotal.mul(D(match.percentOff)).dividedBy(100)
        : D(0);
      return {
        id: oi.id,
        unitPriceAtOrder: unit,
        lineSubtotal,
        lineDiscount,
      };
    });

    // Recompute pricing based on the actual items accepted into the order
    const eligibleItemsForCalc = orderItems.map((oi) => ({
      productId: oi.productId,
      unitPrice: unitMap.get(oi.productId) ?? "0",
      quantity: oi.quantity,
    }));
    const orderPricing = calculatePricing(
      eligibleItemsForCalc,
      tiers,
      thresholds
    );

    const breakdownJson = orderPricing.breakdown.map((b) => ({
      key: b.key,
      label: b.label,
      amount: b.amount.toFixed(2),
      meta: b.meta,
    }));

    await persistPricingSnapshot(
      order.id,
      orderPricing,
      itemSnapshots,
      breakdownJson
    );

    return {
      saleOrderId: order.id,
      message: "Order placed. Pricing snapshot saved.",
      summary: {
        subtotal: orderPricing.subtotal.toFixed(2),
        productDiscount: orderPricing.productDiscount.toFixed(2),
        cartDiscount: orderPricing.cartDiscount.toFixed(2),
        discountTotal: orderPricing.discountTotal.toFixed(2),
        total: orderPricing.total.toFixed(2),
      },
    };
  } catch (err) {
    handlePrismaError(err, "checkout.placeOrder");
    throw err;
  }
}

module.exports = {
  placeOrder,
  getCartLinesForCart,
  callPlaceOrdersProc,
  findRecentPackingOrder,
  getOrderItems,
  persistPricingSnapshot,
};
