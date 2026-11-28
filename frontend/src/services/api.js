import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

// Gets a readable error message from an axios error
export const getErrorMessage = (err) => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.request) return "Cannot reach the server. Please check your connection";
  return err.message || "Something went wrong";
};

export default api;