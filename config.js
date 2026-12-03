// Hier die Daten aus Supabase eintragen (Project Settings → API Keys / Data API).
// Der "publishable" bzw. "anon" Key darf öffentlich sein – die Daten schützt die
// Zeilen-Sicherheit (Row Level Security) aus supabase-setup.sql.
// NIEMALS den "secret" / "service_role" Key hier eintragen!
window.HP_CONFIG = {
  supabaseUrl: "https://DEIN-PROJEKT.supabase.co",
  supabaseKey: "DEIN-PUBLISHABLE-ODER-ANON-KEY",
  // true = auf der Anmeldeseite gibt es "Neues Konto erstellen".
  // Für die Familie reicht false: Konten im Supabase-Dashboard anlegen.
  allowSignup: false
};
