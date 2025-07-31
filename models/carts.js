const { query } = require("../database");
const { prismaClient, PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const {
  EMPTY_RESULT_ERROR,
  SQL_ERROR_CODE,
  UNIQUE_VIOLATION_ERROR,
  FOREIGN_KEY_VIOLATION_ERROR,
} = require("../errors");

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

module.exports.addCartItem = async function (cartId, productId, quantity) {
  const parsedCartId = Number(cartId);
  const parsedProductId = Number(productId);
  const parsedQuantity = Number(quantity);

  // Checks if each input is an integer and a positive number
  if (
    !Number.isInteger(parsedCartId) ||
    !Number.isInteger(parsedProductId) ||
    isNaN(parsedQuantity) ||
    parsedQuantity <= 0
  ) {
    throw new Error(
      "Invalid input: cartId, productId must be integers and quantity must be a positive number"
    );
  }

  try {
    // Checks if the item already exists in the user's cart
    const existingCartItem = await prisma.cartItem.findFirst({
      where: {
        cartId: parsedCartId,
        productId: parsedProductId,
      },
    });

    // If the item already exists in the cart, update the quantity to increment it by 1
    if (existingCartItem) {
      return prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: {
          quantity: {
            increment: parsedQuantity,
          },
        },
      });
    }

    // If the item does not exist in the cart, create a new cart item
    return prisma.cartItem.create({
      data: {
        cartId: parsedCartId,
        productId: parsedProductId,
        quantity: parsedQuantity,
      },
    });
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError) {
      switch (error.code) {
        case "P2002":
          throw new UNIQUE_VIOLATION_ERROR(
            "Unique constraint failed on cartItem."
          );
        case "P2003":
          throw new FOREIGN_KEY_VIOLATION_ERROR(
            "Foreign key constraint failed on cartItem."
          );
        case "P2025":
          throw new EMPTY_RESULT_ERROR("Cart item not found.");
        default:
          throw new Error(`Database error: ${error.message}`);
      }
    }
    throw error;
  }
};

module.exports.updateCartItem = async function (cartItemId, quantity) {
  const parsedCartItemId = Number(cartItemId);
  const parsedQuantity = Number(quantity);

  if (
    !Number.isInteger(parsedCartItemId) ||
    isNaN(parsedQuantity) ||
    parsedQuantity < 1
  ) {
    throw new Error("Quantity must be at least 1");
  }

  try {
    return prisma.cartItem.update({
      where: { id: parsedCartItemId },
      data: {
        quantity: parsedQuantity,
      },
    });
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError) {
      switch (error.code) {
        case "P2002":
          throw new UNIQUE_VIOLATION_ERROR(
            "Unique constraint failed on cartItem."
          );
        case "P2003":
          throw new FOREIGN_KEY_VIOLATION_ERROR(
            "Foreign key constraint failed: cart or product does not exist."
          );
        case "P2025":
          throw new EMPTY_RESULT_ERROR("Cart item not found.");
        default:
          throw new Error(`Database error: ${error.message}`);
      }
    }
    throw error;
  }
};

module.exports.getCartItems = async function (cartId) {
  try {
    // Validate cartId
    const parsedCartId = Number(cartId);
    if (isNaN(parsedCartId)) {
      throw new Error("Invalid cart ID.");
    }

    // Fetch items with related product data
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

    // Handle empty cart
    if (!items || items.length === 0) {
      return []; // Let controller handle response formatting
    }

    // Format and compute subtotal
    return items.map((item) => {
      const unitPrice = parseFloat(item.product.unitPrice);
      const quantity = parseFloat(item.quantity);

      return {
        id: item.id,
        productDescription: item.product.description,
        country: item.product.country,
        unitPrice,
        quantity,
      };
    });
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError) {
      switch (error.code) {
        case "P2003":
          throw new Error("Invalid foreign key reference.");
        case "P2025":
          throw new Error("Cart not found.");
        default:
          throw new Error("Database error occurred.");
      }
    }
    throw error;
  }
};

module.exports.getCartSummary = async function (cartId) {
  try {
    // Validate cartId
    const parsedCartId = Number(cartId);
    if (isNaN(parsedCartId)) {
      throw new Error("Invalid cart ID");
    }

    // Fetch all cart items with their product prices
    const summary = await prisma.cartItem.findMany({
      where: { cartId: parsedCartId },
      include: {
        product: {
          select: {
            unitPrice: true,
          },
        },
      },
    });

    // Calculate total quantity and total price
    let totalQuantity = 0;
    let totalPrice = 0;
    for (const item of summary) {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.product.unitPrice);
      totalQuantity += quantity;
      totalPrice += quantity * unitPrice;
    }

    return {
      totalQuantity,
      totalPrice: Number(totalPrice.toFixed(2)),
    };
  } catch (error) {
    if (error instanceof prisma.PrismaClientKnownRequestError) {
      switch (error.code) {
        case "P2003":
          throw new Error("Invalid foreign key reference.");
        case "P2025":
          throw new Error("Cart not found.");
        default:
          throw new Error("Database error occurred.");
      }
    }
    throw error;
  }
};
