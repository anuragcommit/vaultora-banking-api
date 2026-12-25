import { create } from "zustand";
export const useSession = create((set) => ({
  user: null,
  accounts: [],
  signIn: (user) => set({ user, accounts: [] }),
  clear: () => set({ user: null, accounts: [] }),
  add: (account) => set((s) => ({ accounts: [account, ...s.accounts] })),
}));
const media = matchMedia("(prefers-color-scheme: dark)");
export const useTheme = create((set) => ({
  mode: localStorage.getItem("appearance") || "system",
  system: media.matches,
  setMode: (mode) => {
    localStorage.setItem("appearance", mode);
    set({ mode });
  },
}));
media.addEventListener("change", (e) =>
  useTheme.setState({ system: e.matches }),
);
export function useDark() {
  const { mode, system } = useTheme();
  return mode === "system" ? system : mode === "dark";
}
