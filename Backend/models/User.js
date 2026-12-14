
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // UID pengguna dari Firebase Authentication
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
    },

    // Dipertahankan sementara untuk kompatibilitas akun lama
    passwordHash: {
      type: String,
      select: false,
    },

    role: {
      type: String,
      enum: ["admin", "user"],
      default: "user",
    },
  },
  {
    timestamps: true,
    collection: "electromart_users",
  }
);

module.exports = mongoose.model("User", userSchema);
