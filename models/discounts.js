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

/**
 * Loads cart lines with minimal product fields required for pricing/preview.
 * Kept here to keep Prisma access for discount-related flows in one place.
 * @param {number|string} cartId
 * @returns {Promise<Array<{ productId:number, quantity:any, product:{ name:string, imageUrl:string, unitPrice:any, description:string, country:string } }>>}
 */
module.exports.loadCartLinesForPricing = async function (cartId) {
  const id = Number(cartId);
  if (!Number.isInteger(id)) throw new TypeError("Invalid cartId");
  try {
    return await prisma.cartItem.findMany({
      where: { cartId: id },
      select: {
        productId: true,
        quantity: true,
        product: {
          select: {
            name: true,
            imageUrl: true,
            unitPrice: true,
            description: true,
            country: true,
          },
        },
      },
    });
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};
