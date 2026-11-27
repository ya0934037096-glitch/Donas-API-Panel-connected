import axios from "axios";

export const api = axios.create({ baseURL: `${process.env.REACT_APP_BACKEND_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("donas_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const IMAGES = {
  eyes: "https://customer-assets-jt897jd0.emergentagent.net/job_cdb8438a-0a12-47aa-8e64-50035545a5b5/artifacts/363b6207a88f0219_ninja-turtles-donatello-0227-dragonlord.webp",
  staff: "https://customer-assets-jt897jd0.emergentagent.net/job_cdb8438a-0a12-47aa-8e64-50035545a5b5/artifacts/8700df6e21d68f76_5e6c1f72950b710e432e9341378fd26e.jpeg",
  city: "https://customer-assets-jt897jd0.emergentagent.net/job_cdb8438a-0a12-47aa-8e64-50035545a5b5/artifacts/1197270d07f13f19_maxresdefault.jpg",
};

export function formatApiErrorDetail(detail) {
  if (detail == null) return "Algo deu errado. Tente novamente.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

export const errMsg = (e) => formatApiErrorDetail(e.response?.data?.detail) || e.message;
