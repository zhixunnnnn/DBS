const {
  loadActiveProductTiers,
  loadActiveCartThresholds,
  loadCartLinesForPricing,
} = require("../models/discounts");
const { calculatePricing } = require("../utils/discountUtils");
// Use ensureCart from utils; models/carts does not export it
const { ensureCart } = require("../utils/cartUtils");
const checkoutModel = require("../models/checkout");

/**
 * Converts raw cart line rows (with nested product) into inputs expected by the
 * discount engine. This function is deliberately pure and side‑effect free.
 * @param {Array} lines
 * @returns {Array<{productId:number, unitPrice:number, quantity:number}>}
 */
function mapLinesToPricingInputs(lines) {
  return lines.map((l) => ({
    productId: l.productId,
    unitPrice: l.product.unitPrice,
    quantity: l.quantity,
  }));
}

/**
 * Shapes cart line rows into a presentation‑friendly form for the UI.
 * Numbers are normalized at the presentation edge only (no rounding logic is
 * leaked into persistence or pricing layers).
 * @param {Array} lines
 * @returns {Array}
 */
function mapLinesToUI(lines) {
  return lines.map((l) => {
    const unit = Number(l.product.unitPrice);
    const qty = Number(l.quantity);
    const lineSubtotal = +(unit * qty).toFixed(2);
    return {
      name: l.product.name,
      productDescription: l.product.description,
      imageUrl: l.product.imageUrl,
      country: l.product.country,
      unitPrice: unit,
      quantity: qty,
      subTotalPrice: lineSubtotal,
    };
  });
}

/**
 * GET /checkout/preview
 * Controller: returns cart items and discounted totals for the logged‑in member.
 * Responsibilities kept narrow (SRP):
 * - orchestrate model calls (ensure cart, load lines, load discount rules)
 * - invoke pure mapping helpers and discount engine
 * - shape the HTTP response
 */
module.exports.preview = function (req, res) {
  const memberId = req.user.memberId;

  // 1) Ensure the member has a cart, then 2) load minimal cart lines for pricing
  // and 3) load discount rule sets in parallel.
  return ensureCart(memberId)
    .then((cart) => loadCartLinesForPricing(cart.id))
    .then((lines) =>
      Promise.all([
        Promise.resolve(lines),
        loadActiveProductTiers(),
        loadActiveCartThresholds(),
      ])
    )
    .then(([lines, tiers, thresholds]) => {
      // Run discount engine on normalized inputs
      const inputs = mapLinesToPricingInputs(lines);
      const pricing = calculatePricing(inputs, tiers, thresholds);

      // Shape items for UI
      const itemsForUI = mapLinesToUI(lines);

      return res.status(200).json({
        success: true,
        items: itemsForUI,
        summary: {
          subtotal: pricing.subtotal.toFixed(2),
          productDiscount: pricing.productDiscount.toFixed(2),
          cartDiscount: pricing.cartDiscount.toFixed(2),
          discountTotal: pricing.discountTotal.toFixed(2),
          total: pricing.total.toFixed(2),
          breakdown: pricing.breakdown.map((b) => ({
            key: b.key,
            label: b.label,
            amount: b.amount.toFixed(2),
            meta: b.meta,
          })),
        },
      });
    })
    .catch((error) => {
      console.error(error);
      return res.status(500).json({ success: false, message: error.message });
    });
};

module.exports.checkout = function (req, res) {
  const memberId = req.user.memberId;
  return checkoutModel
    .placeOrder(memberId)
    .then((result) => {
      // No order was created (no eligible items)
      if (!result || !result.saleOrderId) {
        return res.status(409).json({
          success: false,
          code: "NO_ELIGIBLE_ITEMS",
          message:
            result?.message ||
            "No items had sufficient stock. No order created; cart unchanged.",
        });
      }

      // Order created
      return res.status(201).json({ success: true, ...result });
    })
    .catch((error) => {
      console.error(error);
      const status = Number.isInteger(error.status) ? error.status : 500;
      return res
        .status(status)
        .json({ success: false, message: error.message });
    });
};
