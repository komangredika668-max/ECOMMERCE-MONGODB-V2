
import api from "../services/api";

export default function ProductCard({ product }) {
    // Menentukan sumber produk
    const source = product.source || "mongodb";

    // ID produk berbeda antara MongoDB dan Firestore
    const id =
        source === "firestore"
            ? product.id
            : product._id;

    const name =
        product.name ||
        product.nama_ikan ||
        product.nama;

    const price =
        product.price ??
        product.harga ??
        0;

    const stock =
        product.stock ??
        product.stok ??
        0;

    const category = product.category ?? product.kategori;

    const categoryName =
        typeof category === "string"
            ? category
            : category?.name || category?.nama_kategori || "";

    const image =
        product.image ||
        product.imageUrl ||
        product.gambar ||
        product.img_url;

    const formattedPrice = new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(price));

    async function addToCart() {
        try {
            const payload = {
                source,
                qty: 1,
                ...(source === "firestore"
                    ? { firestoreProductId: id }
                    : { productId: id }),
            };

            await api.post("/cart/items", payload);

            alert("Ikan berhasil ditambahkan ke keranjang.");
        } catch (error) {
            console.error("Gagal menambahkan ke keranjang:", error);

            if (error.response?.status === 401) {
                alert("Silakan login terlebih dahulu.");
            } else {
                alert(
                    error.response?.data?.message ||
                    "Gagal menambahkan ikan."
                );
            }
        }
    }

    return (
        <article className="overflow-hidden rounded-xl border border-[#dce5e9] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md">

            <div className="flex h-48 items-center justify-center bg-[#e0eff0]">
                {image ? (
                    <img
                        src={image}
                        alt={name}
                        className="h-full w-full object-contain p-3"
                    />
                ) : (
                    <span className="text-xl font-bold text-gray-500">
                        INI IKAN
                    </span>
                )}
            </div>

            <div className="p-4">
                <p className="mb-2 text-xs font-medium text-[#087e83]">
                    {categoryName}
                </p>

                <h3 className="min-h-12 font-bold">
                    {name}
                </h3>

                <p className="mt-2 font-bold text-[#087e83]">
                    {formattedPrice}
                </p>

                <p className="mt-1 text-sm text-gray-500">
                    Stok: {stock}
                </p>

                <div className="mt-4 flex gap-2">
                    <button
                        onClick={addToCart}
                        disabled={!id || Number(stock) <= 0}
                        className="flex-1 rounded-md bg-[#087e83] px-2 py-2 text-sm text-white hover:bg-[#06676b] disabled:opacity-50"
                    >
                        + Keranjang
                    </button>
                </div>
            </div>
        </article>
    );
}
