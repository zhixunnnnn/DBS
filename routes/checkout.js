const express = require("express");
const checkoutController = require("../controllers/checkoutController");
const jwtMiddleware = require("../middleware/jwtMiddleware");

const router = express.Router();

router.use(jwtMiddleware.verifyToken);
router.get("/preview", checkoutController.preview);

module.exports = router;
