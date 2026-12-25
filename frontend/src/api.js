import axios from "axios";
const client = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 15000,
});
async function post(path, body) {
  const { data } = await client.post(path, body);
  if (!data?.success || !data.data) throw new Error("Unexpected response");
  return data;
}
export const sendOtp = (email) => post("/users/send-otp", { email });
export const register = (body) => post("/users/register", body);
export const currentUser = () => post("/users/current-user", {});
export const login = (body) => post("/users/login", body);
export const createAccount = () => post("/accounts/create-account", {});
export function errorText(error, creating = false) {
  const status = error.response?.status;
  if (creating && (!status || status >= 500))
    return "Account creation could not be confirmed. Check with support before retrying.";
  return (
    {
      400: "Check your details and try again.",
      401: creating
        ? "Session expired. Sign in again."
        : "Incorrect email or password.",
      403: "Access denied.",
      409: "This email is already registered.",
      422: "Invalid or expired code. Request a new code after five failed attempts.",
      429: "Too many requests. Please try again later.",
    }[status] ||
    (status
      ? "Service unavailable. Please try again later."
      : "Could not connect to Vaultura. Please try again.")
  );
}
