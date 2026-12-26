export const API = import.meta.env.VITE_API_URL || "https://medpulse-pcom.onrender.com";

export function storedPassword() {
  try { return localStorage.getItem("medpulse-password") || ""; } catch { return ""; }
}
export function storePassword(value) {
  try { localStorage.setItem("medpulse-password", value); } catch { /* storage unavailable */ }
}

export async function request(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { "Content-Type": "application/json", "x-app-password": options.password || "" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "The server could not do that.");
  return data;
}
