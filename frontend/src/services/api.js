
import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5001/api'
});

export function setAccessToken(token) {
    if (token) {
        api.defaults.headers.common.Authorization =
            `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common.Authorization;
    }
}

export default api;
