
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="bg-[#087e83] text-white shadow-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <Link to="/" className="text-2xl font-bold tracking-wide">
          JalaKita
        </Link>

        <nav className="flex flex-wrap items-center gap-6 text-sm font-medium">
          <Link to="/" className="hover:text-teal-200">
            Beranda
          </Link>

          {user ? (
            <>
              <Link to="/cart" className="hover:text-teal-200">
                Keranjang
              </Link>

              <Link to="/my-orders" className="hover:text-teal-200">
                Pesanan Saya
              </Link>

              <span className="text-teal-100">
                Halo, {user?.name || user?.nama || user?.email || "Pengguna"}
              </span>

              <button
                onClick={handleLogout}
                className="rounded-md bg-white px-4 py-2 text-[#087e83] hover:bg-gray-100"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-teal-200">
                Masuk
              </Link>

              <Link
                to="/register"
                className="rounded-md bg-white px-4 py-2 text-[#087e83] hover:bg-gray-100"
              >
                Daftar
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
