const prisma = require("../lib/prisma");
const { handlePrismaError } = require("../utils/errors");

/**
 * Loads active product discount tiers as of the provided date.
 * @param {Date} [now=new Date()] - Reference time for filtering.
 * @returns {Promise<Array<{ productId:number, minQty:any, percentOff:any }>>}
 */
module.exports.loadActiveProductTiers = async function (now = new Date()) {
  if (!(now instanceof Date))
    throw new TypeError("Parameter 'now' must be a Date object");

  try {
    return await prisma.product_discount_tier.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      select: { productId: true, minQty: true, percentOff: true },
      orderBy: [{ productId: "asc" }, { minQty: "desc" }],
    });
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};

/**
 * Loads active cart value discount thresholds as of the provided date.
 * @param {Date} [now=new Date()] - Reference time for filtering.
 * @returns {Promise<Array<{ minCartTotal:any, percentOff:any }>>}
 */
module.exports.loadActiveCartThresholds = async function (now = new Date()) {
  if (!(now instanceof Date))
    throw new TypeError("Parameter 'now' must be a Date object");

  try {
    return await prisma.cart_value_discount.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { minCartTotal: "desc" },
      select: { minCartTotal: true, percentOff: true },
    });
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};
