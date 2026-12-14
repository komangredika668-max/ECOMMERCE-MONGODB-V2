const mongoose = require("mongoose");

const paymentEventSchema = new mongoose.Schema(
  {
    eventKey: {
      type: String,
      required: true,
      unique: true,
    },

    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    transactionId: {
      type: String,
      default: null,
    },

    transactionStatus: {
      type: String,
      required: true,
    },

    processedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: "electromart_payment_events",
  }
);

module.exports = mongoose.model("PaymentEvent", paymentEventSchema);