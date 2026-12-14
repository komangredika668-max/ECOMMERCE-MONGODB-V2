
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function AdminLogin() {
  const { login, logout, loading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);


  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      const user = await login(email, password);

      if (user?.role === "admin") {
        navigate("/admin");
      } else {
        await logout();
        setError("Akun ini tidak memiliki akses sebagai admin.");
      }
    } catch (err) {
      console.error("Login admin gagal:", err);

      const errorCode = err.code;

      if (
        errorCode === "auth/invalid-credential" ||
        errorCode === "auth/user-not-found" ||
        errorCode === "auth/wrong-password"
      ) {
        setError("Email atau password salah.");
      } else {
        setError(
          err.response?.data?.message ||
          "Login gagal. Periksa email dan password."
        );
      }
    }
  }


  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f6f8] px-5 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#dce5e9] bg-white p-8 shadow-lg">

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[#087e83]">
            JalaKita
          </h1>

          <p className="mt-2 text-sm font-semibold text-gray-500">
            ADMINISTRATION PANEL
          </p>

          <h2 className="mt-6 text-2xl font-bold text-[#20313d]">
            Login Admin
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Masuk menggunakan akun administrator.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Email Admin
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukkan email admin"
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83] focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Password
            </label>

            <div className="flex rounded-lg border border-gray-300 focus-within:border-[#087e83] focus-within:ring-2 focus-within:ring-teal-100">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
                className="w-full rounded-lg px-4 py-3 outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-4 text-sm text-[#087e83]"
              >
                {showPassword ? "Sembunyikan" : "Lihat"}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#087e83] py-3 font-semibold text-white transition hover:bg-[#06676b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Memproses..." : "Login sebagai Admin"}
          </button>

        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-sm font-medium text-[#087e83] hover:underline"
          >
            ← Kembali ke Beranda
          </Link>
        </div>

        <p className="mt-6 border-t border-gray-100 pt-5 text-center text-xs text-gray-400">
          Akses khusus administrator JalaKita.
        </p>

      </div>
    </div>
  );
}
