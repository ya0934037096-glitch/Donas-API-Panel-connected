import { IMAGES } from "@/lib/api";

export const PANEL_IMAGES = [
  { key: "eye", label: "Olhar" },
  { key: "city", label: "Cidade" },
  { key: "staff", label: "Bastão" },
  { key: "portrait", label: "Retrato" },
];

const FOCUS = { eye: "50% 33%", portrait: "50% 18%", city: "50% 30%", staff: "50% 35%" };
export const imageFocus = (img) => ({ objectPosition: FOCUS[img] || "50% 35%" });

export const resolveImage = (img) => IMAGES[img] || img || IMAGES.eye;

export const COLORS = ["#8B5CF6", "#EC4899", "#10B981", "#F59E0B", "#06B6D4", "#EF4444", "#3B82F6", "#84CC16"];

export const STATUS_COLOR = { Ativo: "#10B981", "Em desenvolvimento": "#F59E0B", Pausado: "#64748B" };

const hash = (s = "") => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rng = (seed) => {
  let x = seed || 1;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
};

// Example (simulated) series and metrics, deterministic per project
export const wave = (slug, n = 24) => {
  const r = rng(hash(slug));
  const s = r() * 3 + 0.5;
  return Array.from({ length: n }, (_, i) => ({
    h: `${String(i).padStart(2, "0")}h`,
    v: 40 + Math.round(Math.sin(i / 2 + s) * 18 + Math.cos(i * s) * 10 + i + r() * 6),
  }));
};

export const exampleMetrics = (slug) => {
  const r = rng(hash(slug) + 11);
  const req = Math.round(200 + r() * 4800);
  return {
    requests: req.toLocaleString("pt-BR"),
    latency: `${20 + Math.round(r() * 60)}ms`,
    uptime: `${(99.5 + r() * 0.49).toFixed(2).replace(".", ",")}%`,
    errors: Math.round(r() * 40),
    endpoints: 4 + Math.round(r() * 20),
  };
};

export const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

export const NETWORKS = ["Bitcoin", "Ethereum", "BNB", "Solana", "Tron", "Polygon", "USDT", "Outro"];

// Example (simulated) live header data, deterministic per project
const GEO = [
  { flag: "🇧🇷", city: "São Paulo, SP", country: "Brasil" },
  { flag: "🇧🇷", city: "Rio de Janeiro, RJ", country: "Brasil" },
  { flag: "🇵🇹", city: "Lisboa", country: "Portugal" },
  { flag: "🇯🇵", city: "Tokyo", country: "Japão" },
  { flag: "🇺🇸", city: "Miami, FL", country: "EUA" },
  { flag: "🇵🇭", city: "Cebu City", country: "Filipinas" },
  { flag: "🇪🇸", city: "Madrid", country: "Espanha" },
  { flag: "🇩🇪", city: "Berlim", country: "Alemanha" },
];
const DEVICES = ["desktop", "mobile"];
const OS = ["windows", "apple", "android"];
const BROWSERS = ["chrome", "safari", "firefox"];

export const headerMetrics = (slug) => {
  const r = rng(hash(slug) + 7);
  const online = Math.round(r() * 6);
  const away = Math.round(r() * 3);
  const offline = 4 + Math.round(r() * 20);
  const access = Array.from({ length: 4 }, () => {
    const g = GEO[Math.floor(r() * GEO.length)];
    return {
      ...g,
      device: DEVICES[Math.floor(r() * DEVICES.length)],
      os: OS[Math.floor(r() * OS.length)],
      browser: BROWSERS[Math.floor(r() * BROWSERS.length)],
    };
  });
  return {
    online, away, offline,
    clicks: Math.round(r() * 40),
    data: Math.round(r() * 30),
    access,
  };
};
