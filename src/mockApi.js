// ─── API simulée en mémoire (mode hors-ligne) ───────────────────────────────
// Reproduit le comportement du backend dlc-api sans réseau. Les écritures
// mutent un magasin en mémoire : les changements persistent le temps de la
// session (jusqu'au rechargement de la page). Comme le vrai backend, les
// données sont cloisonnées par établissement — chaque appel est scopé à
// l'établissement de la personne actuellement « connectée » dans ce module
// (voir currentUser, posé par login()), jamais à une valeur fournie par l'appelant.

import { MOCK_USERS, MOCK_SETTINGS_BY_SCHOOL, MOCK_REQUESTS, MOCK_SCHOOLS } from "./mockData";

const clone = (v) => JSON.parse(JSON.stringify(v));
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);

// État mutable de la session, initialisé à partir des données d'amorçage.
const store = {
  users:    clone(MOCK_USERS),
  settings: clone(MOCK_SETTINGS_BY_SCHOOL), // { [schoolId]: { ...paramètres } }
  requests: clone(MOCK_REQUESTS),
  schools:  clone(MOCK_SCHOOLS),
  // Ordre de création (le plus récent en premier, comme orderBy createdAt desc)
  seq: MOCK_REQUESTS.length,
};

// Association demande → rang de création, pour reproduire le tri du backend.
const createdRank = new Map(MOCK_REQUESTS.map((r, i) => [r.id, i]));

// Personne actuellement « connectée » dans ce module — posée par login(), effacée
// au prochain rechargement de page. Toutes les fonctions ci-dessous l'utilisent
// pour cloisonner par établissement, exactement comme req.user côté backend.
let currentUser = null;

function nextId(collection) {
  return collection.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

function requireSchoolId() {
  if (!currentUser || !currentUser.schoolId) throw new Error("Aucun établissement actif");
  return currentUser.schoolId;
}

// Calcule l'année scolaire d'une date (ex: "2025-2026") — identique au backend.
function getSchoolYear(dateStr) {
  if (!dateStr) return "Inconnue";
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return month >= 7 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

// ── Utilisateurs ──
export async function login(email, password) {
  await delay();
  const user = store.users.find((u) => u.email === email);
  if (!user || user.password !== password) {
    throw new Error("Identifiants incorrects");
  }
  currentUser = user;
  const school = user.schoolId ? store.schools.find((s) => s.id === user.schoolId) : null;
  return { ...clone(user), school: school ? { id: school.id, name: school.name, logo: school.logo } : null };
}

export async function getUsers() {
  await delay();
  const schoolId = requireSchoolId();
  return clone(store.users)
    .filter((u) => u.schoolId === schoolId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createUser({ name, email, password, roles = [] }) {
  await delay();
  if (!name || !email || !password) throw new Error("name, email et password sont requis");
  if (store.users.some((u) => u.email === email)) {
    throw new Error("Cet identifiant courriel est déjà utilisé");
  }
  const user = { id: nextId(store.users), name, email, password, roles, schoolId: requireSchoolId() };
  store.users.push(user);
  return clone(user);
}

export async function updateUserRoles(id, roles) {
  await delay();
  const schoolId = requireSchoolId();
  const user = store.users.find((u) => u.id === Number(id) && u.schoolId === schoolId);
  if (!user) throw new Error("Utilisateur introuvable");
  user.roles = roles;
  return clone(user);
}

export async function deleteUser(id) {
  await delay();
  const schoolId = requireSchoolId();
  const idx = store.users.findIndex((u) => u.id === Number(id) && u.schoolId === schoolId);
  if (idx === -1) throw new Error("Utilisateur introuvable");
  store.users.splice(idx, 1);
  return { message: "Utilisateur supprimé" };
}

// ── Demandes ──
export async function getRequests(params = {}) {
  await delay();
  const schoolId = requireSchoolId();
  const { type, status, authorId, schoolYear } = params;
  let result = store.requests.filter((r) => {
    if (r.schoolId !== schoolId) return false;
    if (type && r.type !== type) return false;
    if (status && r.status !== status) return false;
    if (authorId && r.authorId !== Number(authorId)) return false;
    if (schoolYear && getSchoolYear(r.date) !== schoolYear) return false;
    return true;
  });
  // orderBy createdAt desc : les plus récentes en premier.
  result = result.sort((a, b) => (createdRank.get(b.id) ?? 0) - (createdRank.get(a.id) ?? 0));
  return clone(result);
}

export async function createRequest(data) {
  await delay();
  const { type, title, authorId, authorName, date, formData, status, historyComment, requestNumber } = data;
  if (!type || !title || !authorId || !authorName || !date || !formData) {
    throw new Error("Champs obligatoires manquants");
  }
  const initialStatus = status || "soumise";
  const request = {
    id: nextId(store.requests),
    type, title, status: initialStatus,
    requestNumber: requestNumber || undefined,
    authorId: Number(authorId), authorName, date,
    schoolId: requireSchoolId(),
    formData: clone(formData),
    history: [{ status: initialStatus, by: authorName, date: today(), comment: historyComment || "", adminComment: "" }],
  };
  store.requests.push(request);
  createdRank.set(request.id, ++store.seq); // le plus récent → rang le plus élevé
  return clone(request);
}

function findRequest(id) {
  const schoolId = requireSchoolId();
  const request = store.requests.find((r) => r.id === Number(id) && r.schoolId === schoolId);
  if (!request) throw new Error("Demande introuvable");
  return request;
}

export async function actionRequest(id, { newStatus, comment, adminComment, by, updatedRows, numerosCommande }) {
  await delay();
  if (!newStatus || !by) throw new Error("newStatus et by sont requis");
  const request = findRequest(id);
  request.status = newStatus;
  if (updatedRows) request.formData._rows = clone(updatedRows);
  if (numerosCommande) request.formData.numerosCommande = clone(numerosCommande);
  request.history.push({ status: newStatus, by, date: today(), comment: comment || "", adminComment: adminComment || "" });
  return clone(request);
}

export async function updateItems(id, updatedRows) {
  await delay();
  if (!Array.isArray(updatedRows)) throw new Error("updatedRows doit être un tableau");
  const request = findRequest(id);
  request.formData._rows = clone(updatedRows);
  return clone(request);
}

export async function updateRequest(id, { title, formData }) {
  await delay();
  if (!formData) throw new Error("formData requis");
  const request = findRequest(id);
  if (title) request.title = title;
  request.formData = clone(formData);
  return clone(request);
}

export async function deleteRequest(id) {
  await delay();
  const schoolId = requireSchoolId();
  const idx = store.requests.findIndex((r) => r.id === Number(id) && r.schoolId === schoolId);
  if (idx === -1) throw new Error("Demande introuvable");
  store.requests.splice(idx, 1);
  return { message: "Demande supprimée" };
}

export async function deleteSchoolYear(year) {
  await delay();
  const schoolId = requireSchoolId();
  const before = store.requests.length;
  store.requests = store.requests.filter((r) => !(r.schoolId === schoolId && getSchoolYear(r.date) === year));
  const deleted = before - store.requests.length;
  return deleted === 0
    ? { deleted: 0, message: "Aucune demande pour cette année scolaire" }
    : { deleted, message: `${deleted} demande(s) supprimée(s)` };
}

// ── Paramètres (propres à l'établissement de la personne connectée) ──
export async function getSettings() {
  await delay();
  const schoolId = requireSchoolId();
  if (!store.settings[schoolId]) store.settings[schoolId] = {};
  return clone(store.settings[schoolId]);
}

export async function updateSetting(key, value) {
  await delay();
  const schoolId = requireSchoolId();
  if (!store.settings[schoolId]) store.settings[schoolId] = {};
  store.settings[schoolId][key] = clone(value);
  return { key, value: clone(value) };
}

// ── Établissements (superadministrateur) ──
function schoolWithCount(s) {
  return { id: s.id, name: s.name, logo: s.logo, userCount: store.users.filter((u) => u.schoolId === s.id).length };
}

export async function getSchools() {
  await delay();
  return clone(store.schools).map(schoolWithCount).sort((a, b) => a.name.localeCompare(b.name));
}

export async function createSchool({ name, adminName, adminEmail, adminPassword }) {
  await delay();
  if (!name || !adminName || !adminEmail || !adminPassword) {
    throw new Error("name, adminName, adminEmail et adminPassword sont requis");
  }
  if (store.users.some((u) => u.email === adminEmail)) {
    throw new Error("Cet identifiant courriel est déjà utilisé");
  }
  const school = { id: nextId(store.schools), name, logo: null };
  store.schools.push(school);
  store.users.push({ id: nextId(store.users), name: adminName, email: adminEmail, password: adminPassword, roles: ["D"], schoolId: school.id });
  return schoolWithCount(school);
}

export async function updateSchool(id, { name, logo }) {
  await delay();
  const school = store.schools.find((s) => s.id === Number(id));
  if (!school) throw new Error("Établissement introuvable");
  if (name !== undefined) school.name = name;
  if (logo !== undefined) school.logo = logo;
  return schoolWithCount(school);
}

export async function updateMySchool({ name, logo }) {
  await delay();
  const schoolId = requireSchoolId();
  const school = store.schools.find((s) => s.id === schoolId);
  if (!school) throw new Error("Établissement introuvable");
  if (name !== undefined) school.name = name;
  if (logo !== undefined) school.logo = logo;
  return { id: school.id, name: school.name, logo: school.logo };
}
