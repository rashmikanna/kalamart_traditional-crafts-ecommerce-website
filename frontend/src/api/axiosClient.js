import axios from 'axios';

// Every request goes through this client. It adds the login token and, when the
// token has expired, gets a new one and repeats the request once.
const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
const client = axios.create({ baseURL, timeout: 90000 }); // free hosting can take a minute to wake up

// The public demo site, where everyone shares one buyer account
export const isDemo = process.env.REACT_APP_DEMO === 'true';

export const isLoggedIn = () => !!localStorage.getItem('access');

export const saveTokens = ({ access, refresh }) => {
    localStorage.setItem('access', access);
    if (refresh) localStorage.setItem('refresh', refresh);
};

export const clearTokens = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
};

// Turns any API error into one readable sentence.
export const errorText = (err, fallback = 'Something went wrong. Please try again.') => {
    const data = err.response?.data;
    if (!data || typeof data !== 'object') return fallback;
    const flatten = value =>
        Array.isArray(value) ? value.flatMap(flatten)
            : value && typeof value === 'object' ? Object.values(value).flatMap(flatten)
                : [String(value)];
    if (data.error || data.detail) return flatten(data.error || data.detail).join(' ');
    return Object.entries(data)
        .map(([field, value]) => `${field.replace(/_/g, ' ')}: ${flatten(value).join(' ')}`)
        .join(' ') || fallback;
};

client.interceptors.request.use(config => {
    const token = localStorage.getItem('access');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    else delete config.headers.Authorization;
    return config;
});

// Shared, so several requests failing together only refresh once.
let refreshing = null;

const refreshTokens = () => {
    refreshing = refreshing || axios
        .post(`${baseURL}/api/token/refresh/`, { refresh: localStorage.getItem('refresh') })
        .then(res => saveTokens(res.data))
        .catch(err => {
            // Only a rejected token logs the person out, not a network problem.
            if (err.response) clearTokens();
            else throw err;
        })
        .finally(() => { refreshing = null; });
    return refreshing;
};

client.interceptors.response.use(undefined, async error => {
    const { config, response } = error;
    if (response?.status !== 401 || config.retried || !isLoggedIn()) throw error;
    config.retried = true;
    await refreshTokens();
    return client(config);
});

export default client;
