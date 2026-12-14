
const { firebaseAuth } = require("../config/firebase");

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

    // Simpan identitas Firebase pada request
    req.firebaseUser = decoded;

    next();
  } catch (error) {
    console.error("Firebase token verification failed:", error.message);

    return res.status(401).json({
      message: "Token Firebase tidak valid atau sudah kedaluwarsa",
    });
  }
};
