
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { pantauProduk } from "../services/firestoreProductService";
import ProductCard from "../components/ProductCard";
import Navbar from "../components/Navbar";

export default function Home() {
  const [mongoProducts, setMongoProducts] = useState([]);
  const [firestoreProducts, setFirestoreProducts] = useState([]);

  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("Semua");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [firestoreError, setFirestoreError] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const limit = 12;

  // Mengambil produk MongoDB melalui API
  useEffect(() => {
    let active = true;

    async function getMongoProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/products", {
          params: { page, limit },
        });

        if (!active) return;

        const products = (response.data.items || []).map((item) => ({
          ...item,
          source: "mongodb",
        }));

        setMongoProducts(products);
        setTotalPages(Number(response.data.pages || 1));
      } catch (err) {
        console.error("Gagal mengambil produk MongoDB:", err);

        if (active) {
          setError(
            err.response?.data?.message ||
            "Gagal mengambil produk MongoDB."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    getMongoProducts();

    return () => {
      active = false;
    };
  }, [page]);

  // Memantau perubahan produk Firestore secara real-time
  useEffect(() => {
  const unsubscribe = pantauProduk(
    (products) => {
      setFirestoreProducts(products);
      setFirestoreError("");
    },
    (error) => {
      setFirestoreError(error.message);
    }
  );

  return unsubscribe;
}, []);

  // Menggabungkan produk MongoDB dan Firestore
  const products = useMemo(() => {
    return [...mongoProducts, ...firestoreProducts];
  }, [mongoProducts, firestoreProducts]);

  // Mengambil kategori produk
  const categories = useMemo(() => {
    const values = products
      .map((item) => {
        const value = item.category ?? item.kategori;

        return typeof value === "string"
          ? value
          : value?.name || value?.nama_kategori || "";
      })
      .filter(Boolean);

    return ["Semua", ...new Set(values)];
  }, [products]);

  // Pencarian dan filter kategori
  const filteredProducts = products.filter((item) => {
    const name = (
      item.name ||
      item.nama_ikan ||
      item.nama ||
      ""
    ).toLowerCase();

    const rawCategory = item.category ?? item.kategori;

    const itemCategory =
      typeof rawCategory === "string"
        ? rawCategory
        : rawCategory?.name || rawCategory?.nama_kategori || "";

    return (
      name.includes(keyword.toLowerCase()) &&
      (category === "Semua" || itemCategory === category)
    );
  });

  function changePage(newPage) {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f6f8] text-[#20313d]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-5 py-8">
        <section className="mb-7">
          <h1 className="text-3xl font-bold">
            Katalog Ikan JalaKita
          </h1>

          <p className="mt-2 text-gray-600">
            Temukan berbagai jenis ikan yang tersedia di JalaKita.
          </p>
        </section>

        <section className="mb-8 rounded-xl border border-[#dce5e9] bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-bold">
            Pencarian Ikan
          </h2>

          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Cari nama ikan..."
            className="w-full rounded-lg border border-[#b9c7ce] px-4 py-3 outline-none focus:border-[#087e83]"
          />

          <h3 className="mb-3 mt-5 font-semibold">
            Kategori
          </h3>

          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`rounded-lg border px-4 py-2 ${
                  category === item
                    ? "border-[#087e83] bg-[#087e83] text-white"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold">
              Daftar Ikan
            </h2>

            <span className="text-sm text-gray-500">
              {loading
                ? "Memuat..."
                : `${filteredProducts.length} ikan ditampilkan`}
            </span>
          </div>

          {loading && (
            <div className="rounded-xl bg-white p-10 text-center text-gray-500">
              Memuat data ikan...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl bg-white p-8 text-center">
              <p className="text-red-600">{error}</p>

              <button
                onClick={() => setPage((current) => current)}
                className="mt-4 rounded-md bg-[#087e83] px-5 py-2 text-white"
              >
                Muat ulang halaman
              </button>
            </div>
          )}

          {firestoreError && (
            <p className="mb-4 text-sm text-red-600">
              Firestore: {firestoreError}
            </p>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <div className="rounded-xl bg-white p-10 text-center text-gray-500">
              Tidak ada ikan yang ditemukan.
            </div>
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((item) => (
                <ProductCard
                  key={
                    item.source === "firestore"
                      ? item.id
                      : item._id
                  }
                  product={item}
                />
              ))}
            </div>
          )}

          {!loading && !error && (
            <div className="mt-10 flex items-center justify-center gap-4">
              <button
                onClick={() => changePage(page - 1)}
                disabled={page === 1}
                className="rounded-lg border border-[#087e83] px-5 py-2 text-[#087e83] disabled:opacity-40"
              >
                Sebelumnya
              </button>

              <span>
                Halaman {page} dari {totalPages}
              </span>

              <button
                onClick={() => changePage(page + 1)}
                disabled={page >= totalPages}
                className="rounded-lg border border-[#087e83] px-5 py-2 text-[#087e83] disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
