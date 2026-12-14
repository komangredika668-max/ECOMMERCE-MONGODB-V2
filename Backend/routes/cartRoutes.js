
const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const cartController = require("../controller/cartController");

// Semua endpoint Cart wajib login
router.use(auth);

// Melihat keranjang
router.get("/", cartController.getCart);

// Menambahkan produk ke keranjang
router.post("/items", cartController.addToCart);

// Menghapus produk dari keranjang
router.delete("/items/:id", cartController.removeFromCart);

// Pengujian koneksi Firestore
router.get("/test-firestore", cartController.testFirestore);

module.exports = router;
