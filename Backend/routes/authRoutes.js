
const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");
const firebaseAuthMiddleware = require("../middleware/firebaseAuthMiddleware");

// Registrasi profil pengguna MongoDB
router.post(
  "/register",
  firebaseAuthMiddleware,
  authController.register
);

// Login dan mengambil profil pengguna MongoDB
router.post(
  "/login",
  firebaseAuthMiddleware,
  authController.login
);

module.exports = router;
