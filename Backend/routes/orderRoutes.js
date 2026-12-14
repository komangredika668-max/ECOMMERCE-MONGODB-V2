
const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const orderController = require("../controller/orderController");

// Checkout
router.post(
    "/checkout",
    auth,
    orderController.checkout
);

// Riwayat pesanan pengguna
router.get(
    "/my-orders",
    auth,
    orderController.getMyOrders
);
router.post("/:orderId/cancel", auth, orderController.cancelOrder);

module.exports = router;
