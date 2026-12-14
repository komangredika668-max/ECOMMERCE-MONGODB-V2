
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function Cart() {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/cart");
      const data = response.data.data;

      setCart(data?.items || []);
    } catch (err) {
      console.error("Gagal mengambil keranjang:", err);
      setError(
        err.response?.data?.message ||
        "Gagal mengambil data keranjang."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const removeItem = async (id) => {
    try {
      await api.delete(`/cart/items/${id}`);
      await loadCart();
    } catch (err) {
      console.error("Gagal menghapus produk:", err);
      alert(
        err.response?.data?.message ||
        "Gagal menghapus produk dari keranjang."
      );
    }
  };

  const getProduct = (item) => {
    return item.productId;
  };

  const getPrice = (item) => {
    const product = getProduct(item);
    return Number(product?.price ?? product?.harga ?? 0);
  };

  const getQuantity = (item) => {
    return Number(item.qty ?? 1);
  };

  const getName = (item) => {
    const product = getProduct(item);

    return (
      product?.name ||
      product?.nama_ikan ||
      product?.nama ||
      "Produk"
    );
  };

  const total = cart.reduce((sum, item) => {
    return sum + getPrice(item) * getQuantity(item);
  }, 0);

  const totalQuantity = cart.reduce((sum, item) => {
    return sum + getQuantity(item);
  }, 0);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Memuat keranjang...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">

        <div className="mb-6">
          <Link
            to="/"
            className="text-sm text-teal-700 hover:underline"
          >
            ← Kembali ke katalog
          </Link>

          <h1 className="mt-3 text-2xl font-bold text-gray-800">
            Keranjang Belanja
          </h1>
        </div>

        {error && (
          <div className="rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        {!error && cart.length === 0 && (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-gray-700">
              Keranjang masih kosong
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Silakan pilih ikan dari katalog terlebih dahulu.
            </p>

            <Link
              to="/"
              className="mt-5 inline-block rounded-lg bg-teal-700 px-5 py-3 text-white hover:bg-teal-800"
            >
              Lihat Katalog
            </Link>
          </div>
        )}

        {cart.length > 0 && (
          <div className="grid gap-6 md:grid-cols-3">

            <section className="space-y-3 md:col-span-2">
              <h2 className="mb-3 text-lg font-bold text-gray-800">
                Produk
              </h2>

              {cart.map((item) => {
                const product = getProduct(item);

                return (
                  <article
                    key={item._id}
                    className="flex items-center justify-between gap-4 rounded-xl bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-800">
                        {getName(item)}
                      </h3>

                      <p className="mt-1 text-sm text-teal-700">
                        Rp {getPrice(item).toLocaleString("id-ID")}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        Jumlah: {getQuantity(item)}
                      </p>

                      <p className="mt-1 text-sm font-semibold text-gray-700">
                        Subtotal: Rp{" "}
                        {(
                          getPrice(item) * getQuantity(item)
                        ).toLocaleString("id-ID")}
                      </p>
                    </div>

                    <button
                      onClick={() => removeItem(item._id)}
                      className="shrink-0 rounded-lg bg-red-700 px-3 py-2 text-sm text-white hover:bg-red-500"
                    >
                      Hapus
                    </button>
                  </article>
                );
              })}
            </section>

            <aside className="h-fit rounded-xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-gray-800">
                Ringkasan Belanja
              </h2>

              <div className="mt-5 flex justify-between text-sm text-gray-600">
                <span>Total Jenis Produk</span>
                <span>{cart.length} jenis</span>
              </div>

              <div className="mt-3 flex justify-between text-sm text-gray-600">
                <span>Total Jumlah Ikan</span>
                <span>{totalQuantity} item</span>
              </div>

              <div className="mt-4 flex justify-between border-t pt-4 font-bold text-gray-800">
                <span>Total Harga</span>
                <span>
                  Rp {total.toLocaleString("id-ID")}
                </span>
              </div>

              <Link
                to="/checkout"
                className="mt-6 block rounded-lg bg-teal-700 px-4 py-3 text-center font-semibold text-white hover:bg-teal-800"
              >
                Lanjut Checkout
              </Link>

              <Link
                to="/"
                className="mt-3 block text-center text-sm text-teal-700 hover:underline"
              >
                Lanjut Belanja
              </Link>
            </aside>

          </div>
        )}
      </div>
    </main>
  );
}
