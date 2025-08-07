const prisma = require("../prisma");
const {
  checkExistingCartItem,
  parseCartItemInput,
  calculateNewQuantity,
  validateStock,
  getCartItemById,
  parseCartId,
  formatCartItem,
  handlePrismaError,
  parseCartAndCartItemId,
  assertCartItemOwnership,
  calculateCartSummary,
} = require("../utils/cartUtils");
const { getProductById } = require("../utils/productUtils");

// Ensures that the user has a cart, if not it will create a cart for the user
module.exports.ensureCart = async function (memberId) {
  return prisma.cart
    .findFirst({
      where: {
        memberId: memberId,
      },
    })
    .then((cart) => {
      if (cart) return cart;
      return prisma.cart.create({
        data: { memberId: memberId },
      });
    });
};

/**
 * Adds an item to the cart, updating quantity if it already exists.
 * @param {Object} deps - Dependencies (prisma, getProductById, etc.)
 * @param {number|string} cartId
 * @param {number|string} productId
 * @param {number|string} quantity
 * @returns {Promise<Object>} The created or updated cart item.
 */
module.exports.addCartItem = async function (cartId, productId, quantity) {
  try {
    // 1. Parse and validate input
    const { parsedCartId, parsedProductId, parsedQuantity } =
      parseCartItemInput(cartId, productId, quantity);

    // 2. Retrieve product and stock quantity
    const product = await getProductById(productId);
    const stockQuantity = product.stockQuantity;

    // 3. Check if the item is already in the user's cart
    const existingCartItem = await checkExistingCartItem(
      prisma,
      parsedCartId,
      parsedProductId
    );

    // 4. Calculate new quantity and validate stock
    const newQuantity = calculateNewQuantity(parsedQuantity, existingCartItem);
    validateStock(newQuantity, stockQuantity);

    // 5. Update or create cart item in a transaction
    return await prisma.$transaction(async (tx) => {
      if (existingCartItem) {
        return tx.cartItem.update({
          where: { id: existingCartItem.id },
          data: { quantity: newQuantity },
        });
      }
      return tx.cartItem.create({
        data: {
          cartId: parsedCartId,
          productId: parsedProductId,
          quantity: parsedQuantity,
        },
      });
    });
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};

/**
 * Updates the quantity of a cart item, ensuring stock and input validity.
 * @param {number|string} cartItemId - The cart item ID.
 * @param {number|string} quantity - The new quantity to set.
 * @returns {Promise<Object>} The updated cart item.
 * @throws {Error} If input is invalid, cart item or product not found, or stock is insufficient.
 */
module.exports.updateCartItem = async function (cartItemId, quantity) {
  try {
    // Parse and validate input using shared utility
    const { parsedCartId: parsedCartItemId, parsedQuantity } =
      parseCartItemInput(cartItemId, undefined, quantity);

    // Fetch the cart item (throws if not found)
    const cartItem = await getCartItemById(prisma, parsedCartItemId);

    // Fetch the product (throws if not found)
    const product = await getProductById(cartItem.productId);
    const stockQuantity = product.stockQuantity || product.stockquantity;
    if (parsedQuantity > stockQuantity) {
      throw new Error(
        `Cannot update cart: requested quantity (${parsedQuantity}) exceeds available stock (${stockQuantity}).`
      );
    }

    // Update the cart item
    return await prisma.cartItem.update({
      where: { id: parsedCartItemId },
      data: { quantity: parsedQuantity },
    });
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};

/**
 * Retrieves all items in a cart, including related product details.
 * @param {number|string} cartId - The ID of the cart whose items are to be retrieved.
 * @returns {Promise<Array<Object>>} An array of formatted cart items. Returns an empty array if the cart has no items.
 * @throws {Error} If the cart ID is invalid or a database error occurs.
 */
module.exports.getCartItems = async function (cartId) {
  try {
    // 1. Validate cartId using shared utility
    const parsedCartId = parseCartId(cartId);

    // 2. Fetch items with related product data
    const items = await prisma.cartItem.findMany({
      where: { cartId: parsedCartId },
      include: {
        product: {
          select: {
            description: true,
            country: true,
            unitPrice: true,
          },
        },
      },
    });

    // 3. Return formatted items (empty array if none)
    return (items || []).map(formatCartItem);
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};

/**
 * Deletes a cart item after verifying it belongs to the specified cart.
 * @param {number|string} cartId - The ID of the cart to which the item should belong.
 * @param {number|string} cartItemId - The ID of the cart item to delete.
 * @returns {Promise<boolean>} Returns true if the cart item was successfully deleted.
 * @throws {Error} If the input is invalid, the cart item does not exist, does not belong to the cart, or a database error occurs.
 */
module.exports.deleteCartItem = async function (cartId, cartItemId) {
  try {
    // 1. Parse and validate input
    const { parsedCartId, parsedCartItemId } = parseCartAndCartItemId(
      cartId,
      cartItemId
    );

    // 2. Ensure the cart item exists and belongs to the user's cart
    const cartItem = await getCartItemById(prisma, parsedCartItemId);

    // 3. Assert that the cart item belongs to the user's cart
    assertCartItemOwnership(cartItem, parsedCartId);

    // 4. Delete the cart item
    await prisma.cartItem.delete({
      where: { id: parsedCartItemId },
    });
    return true;
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};

/**
 * Retrieves a summary of the cart, including total quantity and total price.
 * @param {number|string} cartId - The ID of the cart to summarize.
 * @returns {Promise<{ totalQuantity: number, totalPrice: number }>} The cart summary.
 * @throws {Error} If the cart ID is invalid or a database error occurs.
 */
module.exports.getCartSummary = async function (cartId) {
  try {
    const parsedCartId = parseCartId(cartId);

    // Fetch all cart items with their product prices
    const items = await prisma.cartItem.findMany({
      where: { cartId: parsedCartId },
      include: {
        product: {
          select: {
            unitPrice: true,
          },
        },
      },
    });

    return calculateCartSummary(items);
  } catch (error) {
    handlePrismaError(error);
    throw error;
  }
};
