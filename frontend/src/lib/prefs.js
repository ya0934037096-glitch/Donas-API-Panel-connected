// Panel preferences (theme + sound) saved on this device, plus small helpers for the live tracking UI.
const THEME_KEY = "donas_theme";
const SOUND_KEY = "donas_sound";

export const getTheme = () => localStorage.getItem(THEME_KEY) || "dark";
export const applyTheme = (t = getTheme()) => {
  document.documentElement.classList.toggle("light", t === "light");
  document.documentElement.classList.toggle("dark", t !== "light");
};
export const setTheme = (t) => { localStorage.setItem(THEME_KEY, t); applyTheme(t); window.dispatchEvent(new Event("donas-theme")); };

export const getSound = () => localStorage.getItem(SOUND_KEY) !== "off";
export const setSound = (on) => localStorage.setItem(SOUND_KEY, on ? "on" : "off");

let ctx;
// kind: visit | click | data | on
export const beep = (kind = "visit") => {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const notes = { visit: [880, 1320], click: [660], data: [523, 784, 1046], on: [740, 988] }[kind] || [880];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.11;
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.2);
    });
  } catch { /* audio not available */ }
};

/* ---- Notification MP3 ---- */
const NOTIFICATION_MP3_URL = "https://customer-assets-7cd3h4nn.emergentagent.net/job_ola-projeto-5--3c8s6zfc/artifacts/03c8a76b79f47cfd_mensagem_msn_toquesengracadosmp3.com.mp3";
let notificationAudio = null;

export const playNotificationSound = () => {
  try {
    if (!notificationAudio) {
      notificationAudio = new Audio(NOTIFICATION_MP3_URL);
      notificationAudio.volume = 0.7;
    }
    // Reset to start if already playing
    notificationAudio.currentTime = 0;
    notificationAudio.play().catch(() => { /* autoplay blocked */ });
  } catch { /* audio not available */ }
};

/* ---- Browser Notification ---- */
export const requestNotificationPermission = () => {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
};

export const showBrowserNotification = (title, body) => {
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/favicon.ico", tag: "donas-visitor" });
    }
  } catch { /* notification not available */ }
};

export const flagOf = (cc = "") =>
  /^[A-Za-z]{2}$/.test(cc) ? String.fromCodePoint(...cc.toUpperCase().split("").map((c) => 127397 + c.charCodeAt(0))) : "🌐";

export const placeOf = (a) => [a.country || a.country_code, a.city].filter(Boolean).join(" - ") || a.ip || "Local desconhecido";

export const ago = (iso) => {
  if (!iso) return "—";
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `há ${s}s`;
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return new Date(iso).toLocaleString("pt-BR");
};

export const STATE_META = {
  online: { label: "Online", color: "#10B981" },
  away: { label: "Ausente", color: "#F59E0B" },
  offline: { label: "Offline", color: "#64748B" },
};
