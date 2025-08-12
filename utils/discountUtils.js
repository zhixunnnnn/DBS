const { Prisma } = require("@prisma/client");
const D = (v) => new Prisma.Decimal(v);

/** Normalize cart items to Decimals */
function normalizeItems(items) {
  const arr = Array.isArray(items) ? items : [];
  return arr.map((i) => ({
    productId: Number(i.productId),
    unitPrice: D(i.unitPrice),
    quantity: D(i.quantity),
  }));
}

/** Build index: productId -> tiers[], each with Decimal fields; sort best-first by minQty desc */
function buildTierIndex(tiers) {
  const index = new Map();
  const arr = Array.isArray(tiers) ? tiers : [];
  for (const t of arr) {
    const pid = Number(t.productId);
    if (!Number.isFinite(pid)) continue;
    const list = index.get(pid) || [];
    list.push({ minQty: D(t.minQty), percent: D(t.percentOff) });
    index.set(pid, list);
  }
  for (const list of index.values())
    list.sort((a, b) => b.minQty.cmp(a.minQty));
  return index;
}

/** Pick the first tier whose minQty is satisfied by qty */
function pickBestTier(tiersForProduct, qty) {
  return (
    (tiersForProduct || []).find((t) => qty.greaterThanOrEqualTo(t.minQty)) ||
    null
  );
}

/** Sort cart thresholds best-first (highest minCartTotal first) and normalize to Decimals */
function normalizeThresholds(thresholds) {
  const arr = Array.isArray(thresholds) ? thresholds : [];
  return arr
    .map((t) => ({ minCartTotal: D(t.minCartTotal), percent: D(t.percentOff) }))
    .sort((a, b) => b.minCartTotal.cmp(a.minCartTotal));
}

/** Apply product-tier discounts per line */
function applyProductTiers(items, tierIndex) {
  let subtotal = D(0);
  let productDiscount = D(0);
  const breakdownLines = [];

  for (const line of items) {
    const lineSub = line.unitPrice.mul(line.quantity);
    subtotal = subtotal.plus(lineSub);

    const list = tierIndex.get(line.productId) || [];
    const best = pickBestTier(list, line.quantity);
    if (best) {
      const disc = lineSub.mul(best.percent).dividedBy(100);
      productDiscount = productDiscount.plus(disc);
      breakdownLines.push({
        key: "product.tier",
        label: `Buy ≥ ${best.minQty.toString()} → ${best.percent.toString()}% off`,
        amount: disc,
        meta: { productId: line.productId },
      });
    }
  }

  return { subtotal, productDiscount, breakdownLines };
}

/** Apply a single best cart threshold on the given base amount */
function applyCartThreshold(baseAmount, thresholds) {
  const best = thresholds.find((t) =>
    baseAmount.greaterThanOrEqualTo(t.minCartTotal)
  );
  if (!best) return { cartDiscount: D(0), breakdownLine: null };

  const cartDiscount = baseAmount.mul(best.percent).dividedBy(100);
  return {
    cartDiscount,
    breakdownLine: {
      key: "cart.threshold",
      label: `Spend ≥ ${best.minCartTotal.toFixed(
        2
      )} → ${best.percent.toString()}% off`,
      amount: cartDiscount,
    },
  };
}

/**
 * Calculates pricing with product tiers first, then ONE best cart threshold.
 * @param {Array<{productId:number, unitPrice:any, quantity:any}>} items
 * @param {Array<{productId:number, minQty:any, percentOff:any}>} tiers
 * @param {Array<{minCartTotal:any, percentOff:any}>} thresholds
 * @returns {{
 *   subtotal: import("@prisma/client").Prisma.Decimal,
 *   productDiscount: import("@prisma/client").Prisma.Decimal,
 *   cartDiscount: import("@prisma/client").Prisma.Decimal,
 *   discountTotal: import("@prisma/client").Prisma.Decimal,
 *   total: import("@prisma/client").Prisma.Decimal,
 *   breakdown: Array<{key:string,label:string,amount: import("@prisma/client").Prisma.Decimal, meta?:object}>
 * }}
 */
module.exports.calculatePricing = function calculatePricing(
  items,
  tiers,
  thresholds
) {
  const normItems = normalizeItems(items);
  const tierIndex = buildTierIndex(tiers);
  const normThresholds = normalizeThresholds(thresholds);

  // Product tiers first
  const { subtotal, productDiscount, breakdownLines } = applyProductTiers(
    normItems,
    tierIndex
  );

  // Then the single best cart threshold, applied to post-product subtotal
  const postProductSubtotal = subtotal.minus(productDiscount);
  const { cartDiscount, breakdownLine } = applyCartThreshold(
    postProductSubtotal,
    normThresholds
  );

  const breakdown = breakdownLine
    ? [...breakdownLines, breakdownLine]
    : breakdownLines;
  const discountTotal = productDiscount.plus(cartDiscount);

  let total = postProductSubtotal.minus(cartDiscount);
  if (total.lessThan(0)) total = D(0);

  return {
    subtotal,
    productDiscount,
    cartDiscount,
    discountTotal,
    total,
    breakdown,
  };
};
