import { Link } from 'react-router-dom';

export default function Users() {
    return (
        <main>
            <h1>Manajemen Pengguna</h1>
            <p>Halaman manajemen pengguna ElectroMart.</p>

            <Link to="/admin">
                Kembali ke Dashboard
            </Link>
        </main>
    );
}