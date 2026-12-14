
import {
    createContext,
    useContext,
    useState,
    useEffect,
    useRef
} from 'react';

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from 'firebase/auth';

import { auth } from '../services/firebase';
import api, { setAccessToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const skipAuthSync = useRef(false);

    // Memulihkan sesi Firebase ketika halaman dibuka kembali
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (skipAuthSync.current) return;

            if (!firebaseUser) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setAccessToken(null);
                setUser(null);
                setLoading(false);
                return;
            }

            try {
                const token = await firebaseUser.getIdToken();

                setAccessToken(token);

                const response = await api.post('/auth/login');

                localStorage.setItem('token', token);
                localStorage.setItem(
                    'user',
                    JSON.stringify(response.data.user)
                );

                setUser(response.data.user);
            } catch (error) {
                console.error('Gagal memulihkan sesi:', error);

                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setAccessToken(null);
                setUser(null);
            } finally {
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    // Registrasi Firebase dan penyimpanan profil MongoDB
    async function register(name, email, password) {
        setLoading(true);
        skipAuthSync.current = true;

        try {
            const credential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const token = await credential.user.getIdToken();

            setAccessToken(token);

            const response = await api.post('/auth/register', {
                name
            });

            const registeredUser = response.data.user;

            localStorage.setItem('token', token);
            localStorage.setItem(
                'user',
                JSON.stringify(registeredUser)
            );

            setUser(registeredUser);

            return registeredUser;
        } finally {
            skipAuthSync.current = false;
            setLoading(false);
        }
    }

    // Login menggunakan Firebase Authentication
    async function login(email, password) {
        setLoading(true);
        skipAuthSync.current = true;

        try {
            const credential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            const token = await credential.user.getIdToken();

            setAccessToken(token);

            const response = await api.post('/auth/login');

            const loggedInUser = response.data.user;

            localStorage.setItem('token', token);
            localStorage.setItem(
                'user',
                JSON.stringify(loggedInUser)
            );

            setUser(loggedInUser);

            return loggedInUser;
        } finally {
            skipAuthSync.current = false;
            setLoading(false);
        }
    }

    // Logout Firebase dan hapus sesi frontend
    async function logout() {
        skipAuthSync.current = true;

        try {
            await signOut(auth);
        } finally {
            localStorage.removeItem('token');
            localStorage.removeItem('user');

            setAccessToken(null);
            setUser(null);

            skipAuthSync.current = false;
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                register,
                login,
                logout,
                loading
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
