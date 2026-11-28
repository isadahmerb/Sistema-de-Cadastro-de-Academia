export async function apiFetch(url: string, init: RequestInit = {}) {
    const token = localStorage.getItem("token");
    const headers = new Headers(init.headers);
    if (token) headers.set("session-token", token);

    const res = await fetch(url, { ...init, headers });

    if (res.status === 401) {
        localStorage.removeItem("token");
        window.location.href = "/login";
    }
    return res;
}