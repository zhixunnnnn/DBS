// productUtils.js - Utility functions for product operations

const productsModel = require("../models/products");

/**
 * Retrieves a product by its ID, with validation.
 * @param {any} productId - The product ID to retrieve.
 * @returns {Promise<Object>} The product object.
 * @throws {Error} If the productId is invalid or not found.
 */
async function getProductById(productId) {
  const parsedProductId = parseInt(productId, 10);
  if (isNaN(parsedProductId)) {
    throw new Error("Invalid product ID");
  }
  const product = await productsModel.retrieveById(parsedProductId);
  if (!product) {
    throw new Error("Product not found");
  }
  return product;
}

/**
 * Checks and returns the stock quantity for a product.
 * @param {any} productId - The product ID to check.
 * @returns {Promise<number>} The stock quantity.
 * @throws {Error} If the productId is invalid or product not found.
 */
async function checkStockQuantity(productId) {
  const product = await getProductById(productId);
  return product.stockQuantity;
}

module.exports = {
  getProductById,
  checkStockQuantity,
};
