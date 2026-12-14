
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';

export default function ProductDetail() {
    const { id } = useParams();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function loadProduct() {
            try {
                const response = await api.get('/products');
                const products = response.data.items || [];

                const selectedProduct = products.find(
                    (item) => String(item._id) === String(id)
                );

                if (!selectedProduct) {
                    setError('Produk tidak ditemukan.');
                } else {
                    setProduct(selectedProduct);
                }
            } catch (err) {
                setError(
                    err.response?.data?.message || 'Gagal mengambil detail produk.'
                );
            } finally {
                setLoading(false);
            }
        }

        loadProduct();
    }, [id]);

    async function addToCart() {
        try {
            await api.post('/cart/items', {
                productId: product._id,
                quantity: 1
            });

            alert('Produk berhasil ditambahkan ke keranjang.');
        } catch (err) {
            alert(
                err.response?.data?.message || 'Gagal menambahkan produk.'
            );
        }
    }

    if (loading) return <main><p>Memuat produk...</p></main>;

    if (error) {
        return (
            <main>
                <p>{error}</p>
                <Link to="/">Kembali ke Beranda</Link>
            </main>
        );
    }

    return (
        <main>
            <h1>{product.name}</h1>
            <p>Harga: Rp {Number(product.price).toLocaleString('id-ID')}</p>
            <p>Stok: {product.stock}</p>

            <button onClick={addToCart}>
                Tambahkan ke Keranjang
            </button>

            <p><Link to="/">Kembali ke Beranda</Link></p>
        </main>
    );
}
