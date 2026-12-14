
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: [
      {
        source: {
          type: String,
          enum: ["mongodb", "firestore"],
          default: "mongodb",
          required: true,
        },

        // ID produk MongoDB
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          default: null,
        },

        // ID dokumen produk Firestore
        firestoreProductId: {
          type: String,
          default: null,
        },

        name: {
          type: String,
          required: true,
        },

        price: {
          type: Number,
          required: true,
        },

        qty: {
          type: Number,
          required: true,
        },

        subtotal: {
          type: Number,
          required: true,
        },
      },
    ],

    total: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "PAID",
        "PROCESSING",
        "SHIPPED",
        "COMPLETED",
        "CANCELLED",
        "EXPIRED",
      ],
      default: "PENDING_PAYMENT",
    },

    checkoutKey: {
      type: String,
      required: true,
    },

    expiresAt: Date,
  },
  {
    timestamps: true,
  }
);

orderSchema.index(
  { userId: 1, checkoutKey: 1 },
  { unique: true }
);

orderSchema.index({
  userId: 1,
  createdAt: -1,
});

module.exports = mongoose.model("Order", orderSchema);
