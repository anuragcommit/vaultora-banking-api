import { create } from "zustand";
const empty = { user: null, accounts: [], receipts: [], selected: "" };
export const useSession = create((set) => ({
  ...empty,
  signIn: (user) => set({ ...empty, user }),
  clear: () => set(empty),
  update: (user) => set((s) => ({ user: { ...s.user, ...user } })),
  select: (selected) => set({ selected }),
  record: (receipt) =>
    set((s) => ({
      receipts: [receipt, ...s.receipts.filter((t) => t._id !== receipt._id)],
    })),
  add: (account) =>
    set((s) => ({ selected: account._id, accounts: [account, ...s.accounts] })),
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
