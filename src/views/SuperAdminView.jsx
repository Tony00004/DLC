import { useState, useEffect } from "react";
import { COLORS } from "../constants";
import { S } from "../styles";
import { resizeImageToDataUrl } from "../utils/image";
import { Topbar } from "../components/Topbar";

export function SuperAdminView({ user, onLogout, client }) {
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [name, setName] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [savingId, setSavingId] = useState(null);

  async function loadSchools() {
    setLoading(true);
    try {
      const data = await client.getSchools();
      setSchools(data);
      setLoadError("");
    } catch (err) {
      setLoadError("Impossible de charger la liste des établissements : " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadSchools(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCreate(e) {
    e.preventDefault();
    setCreating(true);
    setCreateError("");
    try {
      const school = await client.createSchool({ name, adminName, adminEmail, adminPassword });
      setSchools((prev) => [...prev, school].sort((a, b) => a.name.localeCompare(b.name)));
      setName(""); setAdminName(""); setAdminEmail(""); setAdminPassword("");
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  }

  function startEdit(school) {
    setEditingId(school.id);
    setEditName(school.name);
  }

  async function saveEditName(school) {
    setSavingId(school.id);
    try {
      const updated = await client.updateSchool(school.id, { name: editName });
      setSchools((prev) => prev.map((s) => s.id === school.id ? { ...s, ...updated } : s));
      setEditingId(null);
    } catch (err) {
      alert("Erreur lors du renommage : " + err.message);
    } finally {
      setSavingId(null);
    }
  }

  async function handleLogoChange(school, file) {
    if (!file) return;
    setSavingId(school.id);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const updated = await client.updateSchool(school.id, { logo: dataUrl });
      setSchools((prev) => prev.map((s) => s.id === school.id ? { ...s, ...updated } : s));
    } catch (err) {
      alert("Erreur lors de l'envoi du logo : " + err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div style={S.page}>
      <Topbar user={user} onLogout={onLogout} school={{ name: "Super administration" }} />
      <div style={S.content}>
        <div style={{ ...S.card }} className="s-card">
          <h2 style={S.sectionTitle}>🏫 Établissements</h2>
          {loadError && <div style={S.error}>{loadError}</div>}
          {loading ? (
            <p style={{ color: COLORS.gris, fontSize: 14 }}>Chargement…</p>
          ) : schools.length === 0 ? (
            <p style={{ color: COLORS.gris, fontSize: 14 }}>Aucun établissement pour l'instant.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {schools.map((school) => (
                <div key={school.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", border: "1px solid #e5e7eb", borderRadius: 8 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 6, background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
                    {school.logo
                      ? <img src={school.logo} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                      : <span style={{ fontSize: 20 }}>🏫</span>}
                  </div>
                  <div style={{ flex: 1 }}>
                    {editingId === school.id ? (
                      <div style={{ display: "flex", gap: 8 }}>
                        <input style={{ ...S.input, maxWidth: 280 }} value={editName} onChange={(e) => setEditName(e.target.value)} />
                        <button style={S.btnPrimary} disabled={savingId === school.id} onClick={() => saveEditName(school)}>Enregistrer</button>
                        <button style={S.btn} onClick={() => setEditingId(null)}>Annuler</button>
                      </div>
                    ) : (
                      <>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{school.name}</div>
                        <div style={{ fontSize: 12, color: COLORS.gris }}>{school.userCount} utilisateur{school.userCount > 1 ? "s" : ""}</div>
                      </>
                    )}
                  </div>
                  {editingId !== school.id && (
                    <>
                      <label style={{ ...S.btn, fontSize: 12, padding: "6px 12px", cursor: savingId === school.id ? "wait" : "pointer" }}>
                        {savingId === school.id ? "…" : "Changer le logo"}
                        <input type="file" accept="image/*" style={{ display: "none" }}
                          disabled={savingId === school.id}
                          onChange={(e) => handleLogoChange(school, e.target.files?.[0])} />
                      </label>
                      <button style={{ ...S.btn, fontSize: 12, padding: "6px 12px" }} onClick={() => startEdit(school)}>Renommer</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={S.card} className="s-card">
          <h2 style={S.sectionTitle}>+ Nouvel établissement</h2>
          <form onSubmit={handleCreate}>
            <div style={{ marginBottom: 16 }}>
              <label style={S.label}>Nom de l'établissement</label>
              <input style={S.input} value={name} onChange={(e) => setName(e.target.value)} required placeholder="ex. École des Pionniers" />
            </div>
            <p style={{ fontSize: 13, color: COLORS.gris, margin: "0 0 10px", fontWeight: 700 }}>Premier administrateur (rôle « Administrateur ») de cet établissement :</p>
            <div style={S.grid2}>
              <div style={{ marginBottom: 16 }}>
                <label style={S.label}>Nom complet</label>
                <input style={S.input} value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={S.label}>Courriel</label>
                <input style={S.input} type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required />
              </div>
            </div>
            <div style={{ marginBottom: 16, maxWidth: 280 }}>
              <label style={S.label}>Mot de passe temporaire</label>
              <input style={S.input} type="text" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} required />
            </div>
            {createError && <div style={S.error}>{createError}</div>}
            <button type="submit" disabled={creating} style={{ ...S.btnPrimary, opacity: creating ? 0.6 : 1 }}>
              {creating ? "Création…" : "Créer l'établissement"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
