const prisma = require("../lib/prisma");
const {
  loadActiveProductTiers,
  loadActiveCartThresholds,
} = require("../models/discounts");
const { calculatePricing } = require("../utils/discountUtils");
const { ensureCart } = require("../utils/cartUtils");
/**
 * GET /checkout/preview
 * Returns cart items + discounted totals for the logged-in member.
 */
module.exports.preview = async function (req, res) {
  try {
    const memberId = req.user.memberId;

    const cart = await ensureCart(memberId);

    // Fetch cart lines with minimal product fields needed for UI
    const lines = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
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

    // Prepare inputs for the discount engine (all math happens there)
    const itemsForCalc = lines.map((l) => ({
      productId: l.productId,
      unitPrice: l.product.unitPrice,
      quantity: l.quantity,
    }));

    // Load active rules and calculate pricing
    const [tiers, thresholds] = await Promise.all([
      loadActiveProductTiers(),
      loadActiveCartThresholds(),
    ]);
    const pricing = calculatePricing(itemsForCalc, tiers, thresholds);

    // Format items for UI (numbers only; rounding at presentation edge)
    const itemsForUI = lines.map((l) => {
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
  } catch (err) {
    // Last-resort guard; your loaders already normalize Prisma errors
    console.error(err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
