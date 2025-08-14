const prisma = require("../lib/prisma");
const { handlePrismaError } = require("./errors");

/**
 * Invokes the database stored procedure that creates a sale order from a cart.
 * @param {number|string} memberId
 */
module.exports.callPlaceOrdersProc = async function callPlaceOrdersProc(
  memberId
) {
  try {
    await prisma.$executeRaw`CALL public.place_orders(${Number(
      memberId
    )}::int)`;
  } catch (err) {
    // Log raw message for diagnosis before normalization
    // eslint-disable-next-line no-console
    console.error("place_orders failed:", err?.message || err);
    handlePrismaError(err, "checkoutUtils.callPlaceOrdersProc");
    throw err;
  }
};

/**
 * Finds the most recent PACKING order for a member created within N minutes.
 * @param {number|string} memberId
 * @param {number} minutes
 */
module.exports.findRecentPackingOrder = async function findRecentPackingOrder(
  memberId,
  minutes = 2
) {
  try {
    const since = new Date(Date.now() - minutes * 60 * 1000);
    return await prisma.saleOrder.findFirst({
      where: {
        memberId: Number(memberId),
        status: "PACKING",
        orderDatetime: { gte: since },
        // Ensure the order actually has at least one item
        saleOrderItem: { some: {} },
      },
      orderBy: { id: "desc" },
      select: { id: true },
    });
  } catch (err) {
    handlePrismaError(err, "checkoutUtils.findRecentPackingOrder");
    throw err;
  }
};

/**
 * Returns the latest order id for a member, or null if none.
 * @param {number|string} memberId
 */
module.exports.getLatestOrderIdForMember =
  async function getLatestOrderIdForMember(memberId) {
    try {
      const row = await prisma.saleOrder.findFirst({
        where: { memberId: Number(memberId) },
        orderBy: { id: "desc" },
        select: { id: true },
      });
      return row?.id ?? null;
    } catch (err) {
      handlePrismaError(err, "checkoutUtils.getLatestOrderIdForMember");
      throw err;
    }
  };

/**
 * Finds a PACKING order created after the provided timestamp and greater than minId.
 * Guarantees at least one item exists.
 * @param {number|string} memberId
 * @param {Date} startedAt
 * @param {number|null} minId
 */
module.exports.findNewPackingOrderSince =
  async function findNewPackingOrderSince(memberId, startedAt, minId) {
    try {
      return await prisma.saleOrder.findFirst({
        where: {
          memberId: Number(memberId),
          status: "PACKING",
          orderDatetime: { gte: startedAt },
          id: minId ? { gt: Number(minId) } : undefined,
          saleOrderItem: { some: {} },
        },
        orderBy: { id: "desc" },
        select: { id: true },
      });
    } catch (err) {
      handlePrismaError(err, "checkoutUtils.findNewPackingOrderSince");
      throw err;
    }
  };

/**
 * Returns items for a given sale order (id, productId, quantity).
 * @param {number|string} saleOrderId
 */
module.exports.getOrderItems = async function getOrderItems(saleOrderId) {
  try {
    return await prisma.saleOrderItem.findMany({
      where: { saleOrderId: Number(saleOrderId) },
      select: { id: true, productId: true, quantity: true },
    });
  } catch (err) {
    handlePrismaError(err, "checkoutUtils.getOrderItems");
    throw err;
  }
};
