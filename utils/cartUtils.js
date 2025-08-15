const prismaErrorMessages = require("./prismaErrorMessages.json");
const {
  PrismaClientKnownRequestError,
} = require("@prisma/client/runtime/library");
const prisma = require("../lib/prisma");

/**
 * Ensures that a user has a cart. If a cart does not exist for the given memberId,
 * a new cart will be created and returned.
 * @param {string|number} memberId - The unique identifier of the member.
 * @param {object} [prisma=defaultPrisma] - The Prisma client instance (for dependency injection/testing).
 * @returns {Promise<object>} Resolves with the cart object for the user.
 * @throws {TypeError} If memberId is not provided.
 * @example
 * const cart = await ensureCart("user-123");
 */
async function ensureCart(memberId) {
  if (!memberId) throw new TypeError("Parameter 'memberId' is required");
  // Find existing cart
  const cart = await prisma.cart.findFirst({
    where: { memberId },
  });
  if (cart) return cart;
  // Create new cart if not found
  return prisma.cart.create({
    data: { memberId },
  });
}

/**
 * Checks if the item is already in the user's cart.
 * @param {import('@prisma/client').PrismaClient} prisma - The Prisma client instance.
 * @param {number} cartId - The cart ID.
 * @param {number} productId - The product ID.
 * @returns {Promise<Object|null>} The cart item if found, otherwise null.
 */
async function checkExistingCartItem(prisma, cartId, productId) {
  if (!prisma || typeof cartId !== "number" || typeof productId !== "number") {
    throw new Error("Invalid arguments for checkExistingCartItem");
  }
  return prisma.cartItem.findFirst({
    where: {
      cartId,
      productId,
    },
  });
}

/**
 * Parses and validates cart/cart item input.
 * @param {any} cartIdOrCartItemId - The cart ID or cart item ID.
 * @param {any} [productId] - The product ID (optional for some operations).
 * @param {any} quantity - The quantity.
 * @returns {{ parsedCartId: number, parsedProductId: number|undefined, parsedQuantity: number }}
 * @throws {Error} If required values are invalid.
 */
function parseCartItemInput(
  cartIdOrCartItemId,
  productId = undefined,
  quantity
) {
  const parsedCartId = Number(cartIdOrCartItemId);
  const parsedProductId =
    productId !== undefined ? Number(productId) : undefined;
  const parsedQuantity = Number(quantity);
  if (
    !Number.isInteger(parsedCartId) ||
    isNaN(parsedQuantity) ||
    parsedQuantity <= 0
  ) {
    throw new Error(
      "Invalid input: cartId/cartItemId must be integer and quantity must be a positive number"
    );
  }
  if (productId !== undefined && !Number.isInteger(parsedProductId)) {
    throw new Error("Invalid input: productId must be an integer if provided");
  }
  return { parsedCartId, parsedProductId, parsedQuantity };
}

/**
 * Parses and validates a cart ID.
 * @param {any} cartId
 * @returns {number}
 * @throws {Error} If cartId is invalid.
 */
function parseCartId(cartId) {
  const parsedCartId = Number(cartId);
  if (!Number.isInteger(parsedCartId)) {
    throw new Error("Invalid cart ID.");
  }
  return parsedCartId;
}

/**
 * Parses and validates cartId and cartItemId.
 * @param {any} cartId
 * @param {any} cartItemId
 * @returns {{ parsedCartId: number, parsedCartItemId: number }}
 * @throws {Error} If either is invalid.
 */
function parseCartAndCartItemId(cartId, cartItemId) {
  const parsedCartId = Number(cartId);
  const parsedCartItemId = Number(cartItemId);
  if (!Number.isInteger(parsedCartId) || !Number.isInteger(parsedCartItemId)) {
    throw new Error("Invalid cartId or cartItemId.");
  }
  return { parsedCartId, parsedCartItemId };
}

/**
 * Calculates the new quantity for a cart item.
 * @param {number} parsedQuantity - The quantity to add.
 * @param {Object|null} existingCartItem - The existing cart item, if any.
 * @returns {number} The new quantity.
 */
function calculateNewQuantity(parsedQuantity, existingCartItem) {
  if (typeof parsedQuantity !== "number" || parsedQuantity <= 0) {
    throw new Error("Invalid parsedQuantity for calculateNewQuantity");
  }
  let existingQuantity = 0;
  if (existingCartItem && existingCartItem.quantity != null) {
    const coerced = Number(existingCartItem.quantity);
    if (!Number.isNaN(coerced)) {
      existingQuantity = coerced;
    }
  }
  return parsedQuantity + existingQuantity;
}

/**
 * Validates that the new quantity does not exceed available stock.
 * @param {number} newQuantity - The new quantity requested.
 * @param {number} stockQuantity - The available stock.
 * @throws {Error} If newQuantity exceeds stockQuantity.
 */
function validateStock(newQuantity, stockQuantity) {
  if (typeof newQuantity !== "number" || typeof stockQuantity !== "number") {
    throw new Error("Invalid arguments for validateStock");
  }
  if (newQuantity > stockQuantity) {
    throw new Error(
      `Cannot add to cart: requested quantity (${newQuantity}) exceeds available stock (${stockQuantity}).`
    );
  }
}

/**
 * Retrieves a cart item by its unique ID.
 * Throws an error if the cart item is not found or if the ID is invalid.
 * @param {import('@prisma/client').PrismaClient} prisma - The Prisma client instance.
 * @param {number|string} cartItemId - The cart item ID.
 * @returns {Promise<Object>} The cart item object if found.
 * @throws {Error} If cartItemId is invalid or cart item is not found.
 */
async function getCartItemById(prisma, cartItemId) {
  const parsedCartItemId = parseInt(cartItemId, 10);
  if (!prisma || isNaN(parsedCartItemId)) {
    throw new Error("Invalid cart item ID");
  }
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: parsedCartItemId },
  });
  if (!cartItem) {
    throw new Error("Cart item not found");
  }
  return cartItem;
}

/**
 * Calculates the total quantity and total price from cart items.
 * @param {Array<Object>} items - The cart items with product info.
 * @returns {{ totalQuantity: number, totalPrice: number }} The summary.
 */
function calculateCartSummary(items) {
  let totalQuantity = 0;
  let totalPrice = 0;
  for (const item of items) {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.product.unitPrice);
    totalQuantity += quantity;
    totalPrice += quantity * unitPrice;
  }
  return {
    totalQuantity,
    totalPrice: Number(totalPrice.toFixed(2)),
  };
}

/**
 * Asserts that a cart item belongs to the specified cart.
 * Throws an error with status 403 if the cart item does not belong to the cart.
 * @param {Object} cartItem - The cart item object to check.
 * @param {number} cartId - The ID of the cart to verify ownership against.
 * @throws {Error} If the cart item does not belong to the specified cart. The error will have a status property set to 403.
 */
function assertCartItemOwnership(cartItem, cartId) {
  if (cartItem.cartId !== cartId) {
    const err = new Error("Cart item does not belong to this cart");
    err.status = 403;
    throw err;
  }
}

/**
 * Formats a cart item with product details.
 * @param {Object} item - The cart item object from Prisma, including product.
 * @returns {Object} Formatted cart item.
 */
function formatCartItem(item) {
  return {
    id: item.id,
    productDescription: item.product.description,
    country: item.product.country,
    unitPrice: parseFloat(item.product.unitPrice),
    quantity: parseFloat(item.quantity),
  };
}

module.exports = {
  checkExistingCartItem,
  parseCartItemInput,
  calculateNewQuantity,
  validateStock,
  getCartItemById,
  parseCartId,
  formatCartItem,
  parseCartAndCartItemId,
  assertCartItemOwnership,
  calculateCartSummary,
  ensureCart,
};
