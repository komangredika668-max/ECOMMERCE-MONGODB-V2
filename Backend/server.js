
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDB = require("./config/db");
const { connectRedis } = require("./config/redis");

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
  })
);

app.use(
  express.json({
    limit: "100kb",
  })
);

// Endpoint pemeriksaan server
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "ElectroMart V2 Backend berjalan",
  });
});

// Route autentikasi
app.use(
  "/api/auth",
  require("./routes/authRoutes")
);

// Route produk
app.use(
  "/api/products",
  require("./routes/productRoutes")
);
// Route keranjang belanja
app.use(
  "/api/cart",
  require("./routes/cartRoutes")
);
// Route pesanan
app.use("/api/orders", require("./routes/orderRoutes")
);

// Route pembayaran Midtrans
app.use(
  "/api/payments",
  require("./routes/paymentRoutes")
);

// Route Dashboard Admin
app.use(
  "/api/admin",
  require("./routes/dashboardRoutes")
);

// Penanganan error
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: "Terjadi kesalahan server",
  });
});

async function start() {
  try {
    await connectDB();
    await connectRedis();

    const PORT = process.env.PORT || 5001;

    app.listen(PORT, "0.0.0.0", () => {
      console.log(
        `ElectroMart V2 berjalan pada port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Backend gagal dijalankan:", error.message);
    process.exit(1);
  }
}

start();
