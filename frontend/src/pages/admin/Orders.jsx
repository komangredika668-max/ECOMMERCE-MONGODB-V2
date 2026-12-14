
import { Link } from 'react-router-dom';

export default function Orders() {
    return (
        <main>
            <h1>Kelola Pesanan</h1>

            <p>
                Halaman pengelolaan pesanan ElectroMart.
            </p>

            <p>
                Fitur daftar dan pembaruan status pesanan
                akan dihubungkan setelah endpoint admin tersedia.
            </p>

            <Link to="/admin">
                Kembali ke Dashboard
            </Link>
        </main>
    );
}

 