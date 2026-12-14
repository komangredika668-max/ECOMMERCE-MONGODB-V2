
const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const role = require("../middleware/role");

const dashboardController = require("../controller/dashboardController");

router.get(
  "/dashboard",
  auth,
  role("admin"),
  dashboardController.getStatistics
);

module.exports = router;
