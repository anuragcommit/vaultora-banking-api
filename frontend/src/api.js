import { useSession } from "./store";
import { toast } from "sonner";
import axios from "axios";
const client = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 15000,
});
async function post(path, body, method = "post", signal) {
  const { data } = await client.request({
    url: path,
    method,
    data: body,
    signal,
  });
  const nullable = method === "delete" ||
    (method === "get" && path.endsWith("/closure-request"));
  if (!data?.success || (!nullable && data.data == null))
    throw new Error("Unexpected response");
  return data;
}
export const sendOtp = (email) => post("/users/send-otp", { email });
export const register = (body) => post("/users/register", body);
export const currentUser = () => post("/users/current-user", {});
export const login = (body) => post("/users/login", body);
export async function authenticated(path, body = {}, method = "post", signal) {
  const user = useSession.getState().user;
  try {
    const result = await post(
      path,
      method === "get" ? undefined : body,
      method,
      signal,
    );
    if (useSession.getState().user?.userId !== user?.userId)
      throw new Error("Session changed");
    return result;
  } catch (err) {
    if (
      err.response?.status === 401 &&
      err.response.data?.message !== "Invalid password" &&
      useSession.getState().user === user
    ) {
      useSession.getState().clear();
      toast.error("Session expired. Sign in again.");
    }
    throw err;
  }
}
export const getProfile = () => authenticated("/profile/me", undefined, "get");
export const saveDraft = (body) =>
  authenticated("/profile/onboarding", body, "patch");
export const updateProfession = (body) =>
  authenticated("/profile/me", body, "patch");
export const completeProfile = () => authenticated("/profile/complete");
export const checkId = (id, signal) =>
  authenticated(
    "/profile/check-vaultora-id?vaultoraId=" + encodeURIComponent(id),
    undefined,
    "get",
    signal,
  );
export const logout = () => authenticated("/users/logout");
export const saveProfile = (name) =>
  authenticated("/users/update-profile", { name });
export const changePassword = (body) =>
  authenticated("/users/update-password", body);
export const forgotPassword = (email) =>
  post("/users/forgot-password", { email });
export const resetPassword = (body) => post("/users/reset-password", body);
export const transfer = (body, funding) =>
  authenticated(
    funding ? "/transactions/system/initial-funds" : "/transactions",
    body,
  );
export const getUserAccounts = () =>
  authenticated("/accounts", undefined, "get");
export const getAccountBalance = (id) =>
  authenticated(
    "/accounts/" + encodeURIComponent(id) + "/balance",
    undefined,
    "get",
  );
export const eligibility = () => authenticated("/accounts/eligibility");
export const openingCode = (details) =>
  authenticated("/accounts/send-otp", details);
export const createAccount = (otp) =>
  authenticated("/accounts/create-account", { otp });
export function errorText(error, creating = false) {
  const status = error.response?.status;
  const message = error.response?.data?.message;
  if (message === "Invalid password") return "Current password is incorrect.";
  if (creating && status === 400)
    return "The server could not validate the account details.";
  if (
    [400, 403, 404, 409, 422].includes(status) &&
    typeof message === "string" &&
    message.length < 140
  )
    return message;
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
      : "Could not connect to Vaultora. Please try again.")
  );
}
