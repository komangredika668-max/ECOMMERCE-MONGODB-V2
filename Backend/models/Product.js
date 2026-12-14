
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
    },

    stock: {
      type: Number,
      default: 0,
    },

    source_mysql_id: {
      type: Number,
    },

    source: {
      type: String,
    },
  },
  {
    strict: false,
    collection: "products",
  }
);

module.exports = mongoose.model(
  "Product",
  productSchema
);
