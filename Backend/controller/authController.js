
const { z } = require("zod");
const User = require("../models/User");

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
});

exports.register = async (req, res) => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Data registrasi tidak valid",
    });
  }

  try {
    const { name } = result.data;
    const { uid, email } = req.firebaseUser;

    if (!email) {
      return res.status(400).json({
        message: "Email Firebase tidak ditemukan",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email sudah terdaftar di sistem",
      });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      firebaseUid: uid,
      role: "user",
    });

    return res.status(201).json({
      message: "Registrasi berhasil",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Akun sudah terdaftar",
      });
    }

    throw error;
  }
};

exports.login = async (req, res) => {
  const { uid } = req.firebaseUser;

  const user = await User.findOne({
    firebaseUid: uid,
  });

  if (!user) {
    return res.status(404).json({
      message: "Profil pengguna tidak ditemukan. Silakan registrasi terlebih dahulu.",
    });
  }

  return res.json({
    token: req.headers.authorization.split(" ")[1],
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
};
