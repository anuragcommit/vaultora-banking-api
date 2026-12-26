import { create } from "zustand";
const empty = {
  user: null,
  accounts: [],
  accountState: "idle",
  accountRequest: null,
  receipts: [],
  selected: "",
  eligibility: null,
};
export const useSession = create((set) => ({
  ...empty,
  signIn: (user) => {
    localStorage.setItem("vaultura:restore", "1");
    set({ ...empty, user });
  },
  clear: () => {
    localStorage.removeItem("vaultura:restore");
    set(empty);
  },
  update: (user) => set((s) => ({ user: { ...s.user, ...user } })),
  select: (selected) => set({ selected }),
  record: (receipt) =>
    set((s) => ({
      receipts: [receipt, ...s.receipts.filter((t) => t._id !== receipt._id)],
    })),
  setEligibility: (eligibility) => set({ eligibility }),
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

export const useDisplay = create((set) => ({
  privacy: false,
  setPrivacy: (privacy) => set({ privacy }),
  preferred: localStorage.getItem("vaultora:preferred") || "Primary",
  display: localStorage.getItem("vaultora:display") || "Nickname",
  hideBalances: localStorage.getItem("vaultora:hideBalances") === "true",
  mask: localStorage.getItem("vaultora:mask") !== "false",
  choose(key, value) {
    localStorage.setItem("vaultora:" + key, String(value));
    set({ [key]: value });
  },
}));
