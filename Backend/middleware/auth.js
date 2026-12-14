
const { firebaseAuth } = require("../config/firebase");
const User = require("../models/User");

module.exports = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Silakan login",
    });
  }

  try {
    const token = header.split(" ")[1];

    // Verifikasi Firebase ID Token
    const decoded = await firebaseAuth.verifyIdToken(token);

    // Cari profil pengguna berdasarkan Firebase UID
    const user = await User.findOne({
      firebaseUid: decoded.uid,
    });

    if (!user) {
      return res.status(401).json({
        message: "Profil pengguna tidak ditemukan",
      });
    }

    // Pertahankan req.user agar controller lama tetap kompatibel
    req.firebaseUser = decoded;
    req.user = user;

    next();
  } catch (error) {
    if (
      error.code?.startsWith("auth/") ||
      error.name === "FirebaseAuthError"
    ) {
      return res.status(401).json({
        message: "Token Firebase tidak valid atau sudah kedaluwarsa",
      });
    }

    next(error);
  }
};
