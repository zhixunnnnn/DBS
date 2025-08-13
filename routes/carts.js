const express = require("express");
const cartController = require("../controllers/cartsController");
const checkoutController = require("../controllers/checkoutController");
const jwtMiddleware = require("../middleware/jwtMiddleware");

const router = express.Router();

// All routes in this file will use the jwtMiddleware to verify the token
// Here the jwtMiddleware is applied at the router level to apply to all routes in this file eg. router.use(...)

router.use(jwtMiddleware.verifyToken);
router.get("/", cartController.retrieveCartItems);
router.get("/summary", cartController.getCartSummary);
router.post("/create", cartController.createCartItems);
router.put("/update", cartController.updateCartItems);
router.delete("/delete", cartController.deleteCartItems);
router.post("/checkout", checkoutController.checkout);

module.exports = router;
