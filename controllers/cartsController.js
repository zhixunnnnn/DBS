// you can modify the code below to suit your needs
const { EMPTY_RESULT_ERROR, UNIQUE_VIOLATION_ERROR } = require("../errors");
const cartsModel = require("../models/carts");
const { ensureCart } = require("../utils/cartUtils");

module.exports.createCartItems = function (req, res) {
  const memberId = req.user.memberId;
  const { productId, quantity } = req.body;

  return cartsModel
    .ensureCart(memberId)
    .then((cart) => {
      return cartsModel.addCartItem(cart.id, productId, quantity);
    })
    .then(() =>
      res.status(201).json({
        success: true,
        message: "Item successfully added to cart.",
      })
    )
    .catch((error) => {
      console.error(error);
      return res.status(400).json({ success: false, message: error.message });
    });
};

module.exports.updateCartItems = function (req, res) {
  const { cartItemId, quantity } = req.body;

  return cartsModel
    .updateCartItem(cartItemId, quantity)
    .then(() =>
      res.status(201).json({
        success: true,
        message: "Cart item updated successfully.",
      })
    )
    .catch((error) => {
      console.error(error);
      return res.status(400).json({ success: false, message: error.message });
    });
};

module.exports.retrieveCartItems = function (req, res) {
  const memberId = req.user.memberId;

  return cartsModel
    .ensureCart(memberId)
    .then((cart) => cartsModel.getCartItems(cart.id))
    .then((items) => {
      return res.status(200).json({
        success: true,
        message: "Cart items retrieved successfully.",
        items,
      });
    })
    .catch((error) => {
      console.error(error);
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    });
};

module.exports.deleteCartItems = function (req, res) {
  const memberId = req.user.memberId;
  const { cartItemId } = req.body;

  if (!cartItemId) {
    return res
      .status(400)
      .json({ success: false, message: "cartItemId is required." });
  }

  return cartsModel
    .ensureCart(memberId)
    .then((cart) => {
      return cartsModel.deleteCartItem(cart.id, cartItemId);
    })
    .then(() => {
      return res.status(200).json({
        success: true,
        message: "Cart item deleted successfully.",
      });
    })
    .catch((error) => {
      console.error(error);
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    });
};

module.exports.getCartSummary = function (req, res) {
  const memberId = req.user.memberId;

  return cartsModel
    .ensureCart(memberId)
    .then((cart) => cartsModel.getCartSummary(cart.id))
    .then((summary) => {
      return res.status(200).json({
        success: true,
        message: "Cart summary retrieved successfully.",
        summary,
      });
    })
    .catch((error) => {
      console.error(error);
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    });
};
