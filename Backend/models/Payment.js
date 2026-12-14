
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    provider: {
      type: String,
      enum: ["MIDTRANS"],
      default: "MIDTRANS",
    },

    method: {
      type: String,
      default: "SNAP",
    },

    transactionId: {
      type: String,
      default: null,
    },

    orderIdMidtrans: {
      type: String,
      unique: true,
      sparse: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "PENDING",
        "PAID",
        "FAILED",
        "EXPIRED",
        "CANCELLED",
        "REFUNDED",
      ],
      default: "PENDING",
    },

    snapToken: {
      type: String,
      default: null,
    },

    paymentUrl: {
      type: String,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "electromart_payments",
  }
);

module.exports = mongoose.model("Payment", paymentSchema);
