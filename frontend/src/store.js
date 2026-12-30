import { create } from "zustand";
const empty = {
  user: null,
  profile: null,
  deferred: false,
  accounts: [],
  accountState: "idle",
  accountRequest: null,
  payee: null,
  receipts: [],
  selected: "",
  eligibility: null,
};
export const useSession = create((set) => ({
  ...empty,
  setProfile: (profile) => set({ profile }),
  defer: () => {
    sessionStorage.setItem("vaultora:later", "1");
    set({ deferred: true });
  },
  signIn: (user, restoring = false) => {
    if (!restoring) sessionStorage.removeItem("vaultora:later");
    localStorage.setItem("vaultura:restore", "1");
    set({
      ...empty,
      user,
      deferred: sessionStorage.getItem("vaultora:later") === "1",
    });
  },
  clear: () => {
    localStorage.removeItem("vaultura:restore");
    sessionStorage.removeItem("vaultora:later");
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
const root = document.documentElement;
const useAppearance = create((set) => ({
  dark: root.classList.contains("dark"),
  toggle: () => {
    const dark = !useAppearance.getState().dark;
    root.dataset.preference = dark ? "dark" : "light";
    try {
      localStorage.setItem("appearance", root.dataset.preference);
    } catch {}
    set({ dark });
  },
}));
useAppearance.subscribe(({ dark }) => root.classList.toggle("dark", dark));
media.addEventListener("change", ({ matches }) => {
  if (!root.dataset.preference) useAppearance.setState({ dark: matches });
});
export const useDark = () => useAppearance((state) => state.dark);
export const useToggleTheme = () => useAppearance((state) => state.toggle);

export const useDisplay = create((set) => ({
  privacy: false,
  dateStyle:
    ["long", "medium", "short"].find(
      (v) => v === localStorage.getItem("vaultora:dateStyle"),
    ) || "long",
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
