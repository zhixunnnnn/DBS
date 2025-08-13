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
    await prisma.$executeRawUnsafe(
      "CALL public.place_orders($1::int)",
      Number(memberId)
    );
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
