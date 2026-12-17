// Keeps the login token in localStorage so it survives a page refresh.
const TOKEN_KEY = "cc_token";

export function getToken() {
    try {
        return localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

export function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
    try {
        localStorage.removeItem(TOKEN_KEY);
    } catch {
        // storage blocked: nothing to clear
    }
}

// True when a token exists and its expiry date hasn't passed.
// This only decides which page to show; the server still checks the token's signature on every request.
export function isLoggedIn() {
    const token = getToken();
    if (!token) return false;
    try {
        const payloadPart = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(payloadPart));
        return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
    } catch {
        return false;
    }
}
