// Hier die Web-App-Konfiguration aus Firebase einfügen:
// Firebase-Konsole → Projekteinstellungen (Zahnrad) → Allgemein → "Meine Apps" → Web-App → SDK-Einrichtung → "Konfiguration".
// Diese Werte dürfen öffentlich sein. Die Daten schützen die Sicherheitsregeln aus firestore.rules.
window.HP_CONFIG = {
  firebase: {
    apiKey: "DEIN-API-KEY",
    authDomain: "DEIN-PROJEKT.firebaseapp.com",
    projectId: "DEIN-PROJEKT",
    storageBucket: "DEIN-PROJEKT.firebasestorage.app",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:0000000000000000"
  },
  // true = auf der Anmeldeseite kann man sich selbst ein Konto erstellen.
  allowSignup: true
};
