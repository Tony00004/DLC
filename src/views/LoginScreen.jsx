import { useState } from "react";
import { COLORS } from "../constants";
import { S } from "../styles";
import { DLCLogo } from "../components/DLCLogo";
import { Topbar } from "../components/Topbar";
import { DemoBanner } from "../components/DemoBanner";

export function LoginScreen({ onLogin, onOfflineLogin, showDemoAccounts = true }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverUnreachable, setServerUnreachable] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onLogin(email, password);
      setError("");
      setServerUnreachable(false);
    } catch (err) {
      setError(err.message || "Courriel ou mot de passe invalide.");
      setServerUnreachable(!!err.isNetworkError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOfflineClick() {
    setSubmitting(true);
    try {
      await onOfflineLogin(email, password);
      setError("");
    } catch (err) {
      setError(err.message || "Identifiants invalides pour le mode démonstration — essayez l'un des comptes démo ci-dessous.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ ...S.page, display: "flex", flexDirection: "column" }}>
      <Topbar />
      <DemoBanner />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ ...S.card, maxWidth: 460, width: "100%", padding: "0 0 32px", overflow: "hidden" }}>
          <div style={{ background: COLORS.bleu, padding: "36px 32px 28px", textAlign: "center", marginBottom: 28 }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
              <DLCLogo size={110} />
            </div>
            <h2 style={{ margin: "0 0 6px", color: "#fff", fontSize: 24, fontWeight: 700, letterSpacing: "0.04em" }}>Connexion</h2>
            <p style={{ margin: 0, color: "rgba(255,255,255,0.82)", fontSize: 13 }}>Accès réservé au personnel de l'école</p>
            <p style={{ margin: "4px 0 0", color: "rgba(255,255,255,0.6)", fontSize: 11 }}>Réalisé par Anthony Castonguay</p>
          </div>
          <div style={{ padding: "0 32px" }}>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={S.label}>Identifiant (courriel)</label>
              <input
                style={S.input}
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@votre-ecole.ca"
                required
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={S.label}>Mot de passe</label>
              <input style={S.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" />
            </div>
            {error && <div style={S.error}>{error}</div>}
            <button type="submit" disabled={submitting} style={{ ...S.btnPrimary, width: "100%", padding: "12px", marginTop: 16, fontSize: 15, opacity: submitting ? 0.6 : 1 }}>
              {submitting ? "Connexion…" : "Connexion"}
            </button>
          </form>
          {serverUnreachable && (
            <div style={{ marginTop: 16, padding: "12px 14px", background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 6 }}>
              <p style={{ margin: "0 0 8px", fontSize: 12, color: "#9a3412" }}>
                Le serveur DLC est injoignable en ce moment (il peut être en veille ou en maintenance).
                Vous pouvez tout de même consulter l'application en <strong>mode démonstration hors ligne</strong> —
                attention, dans ce mode, <strong>rien de ce que vous ferez ne sera réellement enregistré</strong>.
              </p>
              <button type="button" disabled={submitting} onClick={handleOfflineClick}
                style={{ ...S.btn, width: "100%", padding: "9px", fontSize: 13, borderColor: "#fdba74", color: "#9a3412" }}>
                Continuer en mode démonstration (hors ligne)
              </button>
            </div>
          )}
          {showDemoAccounts && (
          <div style={{ marginTop: 24, padding: "14px 16px", background: "#f6f7f9", borderRadius: 6, fontSize: 12, color: COLORS.gris }}>
            <strong style={{ color: COLORS.bleu, fontSize: 13 }}>Comptes démo</strong>
            <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
              {[
                { email: "mdupont@csslaval.gouv.qc.ca",   pwd: "1234",  nom: "Mario Dumont",   role: "Utilisateur",    color: "#6b7280" },
                { email: "jmartin@csslaval.gouv.qc.ca",   pwd: "1234",  nom: "Jean Martin",     role: "Approbateur",    color: "#0284c7" },
                { email: "plefebvre@csslaval.gouv.qc.ca", pwd: "1234",  nom: "Pierre Lefebvre", role: "Approbateur",    color: "#0284c7" },
                { email: "nroy@csslaval.gouv.qc.ca",      pwd: "1234",  nom: "Nathalie Roy",    role: "Approbateur +",  color: "#2563eb" },
                { email: "sbernard@csslaval.gouv.qc.ca",  pwd: "1234",  nom: "Sophie Bernard",  role: "Vérificateur",   color: "#7c3aed" },
                { email: "ltremblay@csslaval.gouv.qc.ca", pwd: "1234",  nom: "Luc Tremblay",   role: "Agent administratif",     color: "#ea580c" },
                { email: "pgagnon@csslaval.gouv.qc.ca",   pwd: "1234",  nom: "Paula Gagnon",   role: "Magasinier",     color: "#0891b2" },
                { email: "mcaron@csslaval.gouv.qc.ca",    pwd: "1234",  nom: "Michel Caron",   role: "Concierge",      color: "#059669" },
                { email: "admin@csslaval.gouv.qc.ca",     pwd: "admin", nom: "Admin Système",  role: "Administrateur", color: "#dc2626" },
                { email: "arivard@pionniers.ca",          pwd: "1234",  nom: "Alex Rivard",    role: "Administrateur (École des Pionniers)", color: "#dc2626" },
                { email: "superadmin@dlc.app",            pwd: "superadmin", nom: "Super Administrateur", role: "Superadministrateur", color: "#0f172a" },
              ].map(c => (
                <div key={c.email} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "5px 8px", background: "#fff", borderRadius: 5, border: "1px solid #e5e7eb", cursor: "pointer" }}
                  onClick={() => { setEmail(c.email); setPassword(c.pwd); }}>
                  <div>
                    <span style={{ fontWeight: 600, color: "#374151", fontSize: 12 }}>{c.nom}</span>
                    <span style={{ marginLeft: 6, fontSize: 11, background: c.color + "18", color: c.color, borderRadius: 4, padding: "1px 6px", fontWeight: 600 }}>{c.role}</span>
                  </div>
                  <div style={{ fontFamily: "monospace", fontSize: 11, color: COLORS.gris }}>
                    {c.email} / {c.pwd}
                  </div>
                </div>
              ))}
            </div>
            <p style={{ margin: "8px 0 0", fontSize: 11, color: "#9ca3af", textAlign: "center" }}>Cliquez sur un compte pour le sélectionner</p>
          </div>
          )}
          </div>{/* fin padding div */}
        </div>
      </div>
    </div>
  );
}
