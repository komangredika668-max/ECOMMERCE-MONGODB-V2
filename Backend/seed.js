
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = "admin@electromart.com";

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("Akun Admin sudah tersedia.");
      return;
    }

    const passwordHash = await bcrypt.hash(
      "GantiPasswordAdmin123!",
      12
    );                                  

    await User.create({
      name: "Admin ElectroMart",
      email,
      passwordHash,
      role: "admin",
    });

    console.log("Akun Admin berhasil dibuat.");
  } catch (error) {
    console.error("Gagal membuat Admin:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
