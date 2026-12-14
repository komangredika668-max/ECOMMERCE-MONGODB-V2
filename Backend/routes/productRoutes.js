
const express = require("express");
const router = express.Router();

const product = require("../controller/productController");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

// Melihat produk
router.get("/", product.getProducts);

// Menambahkan produk (khusus Admin)
router.post("/", auth, role("admin"), product.createProduct);

// Mengubah produk (khusus Admin)
router.put("/:id", auth, role("admin"), product.updateProduct);

// Menghapus produk (khusus Admin)
router.delete("/:id", auth, role("admin"), product.deleteProduct);

module.exports = router;
