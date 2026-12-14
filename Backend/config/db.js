
const mongoose = require("mongoose");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB berhasil terhubung!");
    console.log("Database:", mongoose.connection.name);
  } catch (error) {
    console.error("Koneksi MongoDB gagal:", error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
