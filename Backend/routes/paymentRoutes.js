const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const paymentController = require("../controller/paymentController");

// Webhook Midtrans
router.post(
  "/notification",
  paymentController.handleNotification
);

// Membuat pembayaran
router.post(
  "/:orderId",
  auth,
  paymentController.createPayment
);

module.exports = router;