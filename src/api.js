// ─── Client API — DLC backend (dlc-api) ──────────────────────────────────────
// Si VITE_API_URL n'est pas défini, l'application bascule sur des données de
// démonstration en mémoire (voir mockApi.js) — aucun backend requis.
import * as mockApi from "./mockApi";

const API_BASE = import.meta.env.VITE_API_URL;
export const USING_MOCK = !API_BASE;

if (USING_MOCK) {
  console.info(
    "[DLC] VITE_API_URL non défini — utilisation des données de démonstration en mémoire. " +
    "Définissez VITE_API_URL (ex: http://localhost:3001/api) pour vous connecter au vrai backend."
  );
}

// Jeton de connexion (JWT) — porté par toutes les requêtes une fois la personne
// connectée. Gardé en mémoire seulement (pas de localStorage) : l'application ne
// persistait déjà pas la session au rechargement de page avant l'authentification.
let authToken = null;
export function setAuthToken(token) { authToken = token; }
export function clearAuthToken() { authToken = null; }

// Permet à App.jsx de réagir à une session expirée (jeton refusé par le serveur)
// en déconnectant proprement la personne plutôt que de laisser échouer silencieusement.
let onUnauthorized = null;
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      ...options,
    });
  } catch {
    // Le serveur n'a pas pu être joint du tout (hors ligne, en veille, etc.) —
    // distingué d'une réponse d'erreur normale pour permettre un repli en mode
    // démonstration côté App.jsx plutôt qu'un simple message d'erreur.
    const err = new Error("Impossible de joindre le serveur DLC API.");
    err.isNetworkError = true;
    throw err;
  }
  let body = null;
  try { body = await res.json(); } catch { /* réponse vide */ }
  if (!res.ok) {
    if (res.status === 401 && onUnauthorized) onUnauthorized();
    throw new Error(body?.error || `Erreur serveur (${res.status})`);
  }
  return body;
}

// Implémentation réseau — utilisée uniquement quand VITE_API_URL est défini.
const httpApi = {
  // ── Utilisateurs ──
  async login(email, password) {
    const { user, token } = await request("/users/login", { method: "POST", body: JSON.stringify({ email, password }) });
    setAuthToken(token);
    return user;
  },
  getUsers() {
    return request("/users");
  },
  createUser({ name, email, password, roles }) {
    return request("/users", { method: "POST", body: JSON.stringify({ name, email, password, roles }) });
  },
  updateUserRoles(id, roles) {
    return request(`/users/${id}/roles`, { method: "PATCH", body: JSON.stringify({ roles }) });
  },
  deleteUser(id) {
    return request(`/users/${id}`, { method: "DELETE" });
  },

  // ── Demandes ──
  getRequests(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return request(`/requests${qs ? `?${qs}` : ""}`);
  },
  createRequest(data) {
    return request("/requests", { method: "POST", body: JSON.stringify(data) });
  },
  actionRequest(id, { newStatus, comment, adminComment, by, updatedRows, numerosCommande }) {
    return request(`/requests/${id}/action`, {
      method: "PATCH",
      body: JSON.stringify({ newStatus, comment, adminComment, by, updatedRows, numerosCommande }),
    });
  },
  updateItems(id, updatedRows) {
    return request(`/requests/${id}/items`, { method: "PATCH", body: JSON.stringify({ updatedRows }) });
  },
  updateRequest(id, { title, formData }) {
    return request(`/requests/${id}`, { method: "PUT", body: JSON.stringify({ title, formData }) });
  },
  deleteRequest(id) {
    return request(`/requests/${id}`, { method: "DELETE" });
  },
  deleteSchoolYear(year) {
    return request(`/requests/school-year/${encodeURIComponent(year)}`, { method: "DELETE" });
  },

  // ── Paramètres ──
  getSettings() {
    return request("/settings");
  },
  updateSetting(key, value) {
    return request(`/settings/${encodeURIComponent(key)}`, { method: "PUT", body: JSON.stringify({ value }) });
  },

  // ── Établissements (superadministrateur) ──
  getSchools() {
    return request("/schools");
  },
  createSchool({ name, adminName, adminEmail, adminPassword }) {
    return request("/schools", { method: "POST", body: JSON.stringify({ name, adminName, adminEmail, adminPassword }) });
  },
  updateSchool(id, { name, logo }) {
    return request(`/schools/${id}`, { method: "PATCH", body: JSON.stringify({ name, logo }) });
  },
  // ── Établissement de la personne connectée (rôle D) ──
  updateMySchool({ name, logo }) {
    return request("/schools/me", { method: "PATCH", body: JSON.stringify({ name, logo }) });
  },
};

// On expose soit le client réseau, soit l'API simulée en mémoire.
const impl = USING_MOCK ? mockApi : httpApi;

export const {
  login,
  getUsers,
  createUser,
  updateUserRoles,
  deleteUser,
  getRequests,
  createRequest,
  actionRequest,
  updateItems,
  updateRequest,
  deleteRequest,
  deleteSchoolYear,
  getSettings,
  updateSetting,
  getSchools,
  createSchool,
  updateSchool,
  updateMySchool,
} = impl;
