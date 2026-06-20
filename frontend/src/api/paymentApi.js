import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

export const createPaymentOrder = async (payload) => {
  const response = await API.post("/payments/create-order", payload);
  return response.data;
};

export const verifyPayment = async (payload) => {
  const response = await API.post("/payments/verify", payload);
  return response.data;
};

export const markPaymentFailure = async (payload) => {
  const response = await API.post("/payments/failure", payload);
  return response.data;
};

export const getPaymentHistory = async () => {
  const response = await API.get("/payments/history");
  return response.data;
};