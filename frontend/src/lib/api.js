import axios from "axios";

export const api = axios.create({ baseURL: `${process.env.REACT_APP_BACKEND_URL}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("donas_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const IMAGES = {
  eye: "https://customer-assets-jt897jd0.emergentagent.net/job_donas-dashboard--1ttuhhas/artifacts/23d362360173120b_images%20%281%29.jpg",
  staff: "https://customer-assets-jt897jd0.emergentagent.net/job_donas-dashboard--1ttuhhas/artifacts/b3a5d9cc1f6c0219_5e6c1f72950b710e432e9341378fd26e.jpeg",
  city: "https://customer-assets-jt897jd0.emergentagent.net/job_donas-dashboard--1ttuhhas/artifacts/047b699f4de71855_maxresdefault.jpg",
  logo: "https://customer-assets-jt897jd0.emergentagent.net/job_donas-dashboard--1ttuhhas/artifacts/bd89ddfa123dfb18_donnas_-_logo-removebg-preview.png",
  portrait: "https://customer-assets-jt897jd0.emergentagent.net/job_donas-dashboard--1ttuhhas/artifacts/257a1bbbd106b9c7_donatelo.jpg",
};

export function formatApiErrorDetail(detail) {
  if (detail == null) return "Algo deu errado. Tente novamente.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).join(" ");
  if (typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

export const errMsg = (e) => formatApiErrorDetail(e.response?.data?.detail) || e.message;
