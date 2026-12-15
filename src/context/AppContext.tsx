import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import {
  IS_OFFICIAL_ONLY,
  detectMissingCatalogRefs,
  ensureItemsLoaded,
  ensureSpellsLoaded,
  getData,
  isItemsLoaded,
  isSpellsLoaded,
  scheduleIdlePreload,
} from "../data/catalog";
import { buildCharacterMarkdown } from "../domain/markdown";
import * as R from "../domain/rules";
import * as S from "../domain/state";
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  getOppositeTheme,
  getThemeDefinition,
  isValidTheme,
  resolveStoredTheme,
} from "../domain/themes";
import { WIZARD_STEPS } from "../domain/wizardHelpers";
import * as I from "../i18n";
import type {
  Character,
  CharacterStore,
  DerivedCharacter,
  LangCode,
  ThemeMode,
} from "../types/dnd";

export interface ToastItem {
  id: number;
  message: string;
  variant: "info" | "error";
}

interface AppState {
  store: CharacterStore;
  currentStep: number;
  lang: LangCode;
  theme: ThemeMode;
  toasts: ToastItem[];
  charsModalOpen: boolean;
  summaryDrawerOpen: boolean;
  mobileActionsOpen: boolean;
  catalogVersion: number;
  itemsLoaded: boolean;
  spellsLoaded: boolean;
  pendingPrint: boolean;
}

type AppAction =
  | { type: "SET_STORE"; store: CharacterStore }
  | { type: "SET_STEP"; step: number }
  | { type: "SET_LANG"; lang: LangCode }
  | { type: "SET_THEME"; theme: ThemeMode }
  | { type: "ADD_TOAST"; toast: ToastItem }
  | { type: "REMOVE_TOAST"; id: number }
  | { type: "SET_CHARS_MODAL_OPEN"; open: boolean }
  | { type: "SET_SUMMARY_DRAWER_OPEN"; open: boolean }
  | { type: "SET_MOBILE_ACTIONS_OPEN"; open: boolean }
  | { type: "MARK_CATALOG_LOADED"; kind: "items" | "spells" | "both" }
  | { type: "SET_PENDING_PRINT"; pending: boolean };

function getInitialTheme(): ThemeMode {
  try {
    if (typeof document !== "undefined") {
      const domTheme = document.documentElement?.dataset?.theme;
      if (isValidTheme(domTheme)) {
        return domTheme;
      }
    }
    if (typeof localStorage !== "undefined") {
      return resolveStoredTheme(localStorage.getItem(THEME_STORAGE_KEY));
    }
  } catch {
    // Ignore storage error
  }
  return "dark";
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_STORE":
      return { ...state, store: action.store };
    case "SET_STEP":
      return { ...state, currentStep: Math.max(1, Math.min(10, action.step)) };
    case "SET_LANG":
      return { ...state, lang: action.lang };
    case "SET_THEME":
      return { ...state, theme: action.theme };
    case "ADD_TOAST":
      return { ...state, toasts: [...state.toasts, action.toast] };
    case "REMOVE_TOAST":
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    case "SET_CHARS_MODAL_OPEN":
      return { ...state, charsModalOpen: action.open };
    case "SET_SUMMARY_DRAWER_OPEN":
      return { ...state, summaryDrawerOpen: action.open };
    case "SET_MOBILE_ACTIONS_OPEN":
      return { ...state, mobileActionsOpen: action.open };
    case "MARK_CATALOG_LOADED":
      return {
        ...state,
        catalogVersion: state.catalogVersion + 1,
        itemsLoaded: action.kind === "items" || action.kind === "both" ? true : state.itemsLoaded,
        spellsLoaded: action.kind === "spells" || action.kind === "both" ? true : state.spellsLoaded,
      };
    case "SET_PENDING_PRINT":
      return { ...state, pendingPrint: action.pending };
    default:
      return state;
  }
}

export interface AppContextValue {
  store: CharacterStore;
  activeChar: Character;
  derived: DerivedCharacter;
  currentStep: number;
  lang: LangCode;
  theme: ThemeMode;
  toasts: ToastItem[];
  charsModalOpen: boolean;
  summaryDrawerOpen: boolean;
  mobileActionsOpen: boolean;
  catalogVersion: number;
  itemsLoaded: boolean;
  spellsLoaded: boolean;
  setStep: (step: number) => void;
  updateActiveChar: (updater: (prev: Character) => Character) => void;
  createNewChar: () => void;
  selectChar: (id: string) => void;
  duplicateChar: (id: string) => void;
  deleteChar: (id: string) => void;
  importJsonFile: (file: File | undefined | null) => void;
  exportActiveJson: () => void;
  exportBackupJson: () => void;
  exportActiveMd: () => void;
  toggleLang: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  showToast: (message: string, variant?: "info" | "error") => void;
  setCharsModalOpen: (open: boolean) => void;
  setSummaryDrawerOpen: (open: boolean) => void;
  setMobileActionsOpen: (open: boolean) => void;
  requestPrint: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function triggerBlobDownload(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export interface AppProviderProps {
  children?: React.ReactNode;
  initialStore?: CharacterStore;
  initialStep?: number;
  skipSideEffects?: boolean;
}

export function AppProvider({
  children,
  initialStore,
  initialStep = 1,
  skipSideEffects = false,
}: AppProviderProps) {
  const [state, dispatch] = useReducer(appReducer, undefined, () => ({
    store: initialStore ?? S.loadStore(),
    currentStep: initialStep,
    lang: I.getLang(),
    theme: getInitialTheme(),
    toasts: [],
    charsModalOpen: false,
    summaryDrawerOpen: false,
    mobileActionsOpen: false,
    catalogVersion: 0,
    itemsLoaded: isItemsLoaded(),
    spellsLoaded: isSpellsLoaded(),
    pendingPrint: false,
  }));

  const storeRef = useRef(state.store);
  storeRef.current = state.store;

  const toastIdRef = useRef(1);
  const lastStorageErrorToastAtRef = useRef(0);
  const pendingLazyItemsRef = useRef(false);
  const pendingLazySpellsRef = useRef(false);

  const showToast = useCallback((message: string, variant: "info" | "error" = "info") => {
    const id = toastIdRef.current++;
    dispatch({ type: "ADD_TOAST", toast: { id, message, variant } });
    if (!skipSideEffects) {
      setTimeout(() => {
        dispatch({ type: "REMOVE_TOAST", id });
      }, variant === "error" ? 5000 : 3200);
    }
  }, [skipSideEffects]);

  const persistStore = useCallback(
    (nextStore: CharacterStore) => {
      if (skipSideEffects) return;
      const res = S.saveStore(nextStore);
      if (!res.ok) {
        const now = Date.now();
        if (now - lastStorageErrorToastAtRef.current > 4000) {
          lastStorageErrorToastAtRef.current = now;
          showToast(
            "Não foi possível salvar localmente (armazenamento cheio ou modo privado). Faça um backup em JSON.",
            "error"
          );
        }
      }
    },
    [showToast, skipSideEffects]
  );

  const activeChar = useMemo(() => {
    const found = state.store.characters.find((c) => c.id === state.store.activeId);
    return found || state.store.characters[0];
  }, [state.store]);

  const derived = useMemo(
    () => R.computeDerived(activeChar),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeChar, state.catalogVersion, state.lang]
  );

  const setStep = useCallback((step: number) => {
    dispatch({ type: "SET_STEP", step });
  }, []);

  const updateActiveChar = useCallback(
    (updater: (prev: Character) => Character) => {
      const currStore = storeRef.current;
      const target = currStore.characters.find((c) => c.id === currStore.activeId) || currStore.characters[0];
      if (!target) return;
      const updated = {
        ...updater(target),
        updatedAt: Date.now(),
      };
      const nextStore: CharacterStore = {
        ...currStore,
        activeId: target.id,
        characters: currStore.characters.map((c) => (c.id === target.id ? updated : c)),
      };
      storeRef.current = nextStore;
      dispatch({ type: "SET_STORE", store: nextStore });
      persistStore(nextStore);
    },
    [persistStore]
  );

  const createNewChar = useCallback(() => {
    const currStore = storeRef.current;
    const fresh = S.createDefaultCharacter();
    const nextStore: CharacterStore = {
      ...currStore,
      activeId: fresh.id,
      characters: [fresh, ...currStore.characters],
    };
    storeRef.current = nextStore;
    dispatch({ type: "SET_STORE", store: nextStore });
    dispatch({ type: "SET_STEP", step: 1 });
    persistStore(nextStore);
    showToast("Nova ficha criada!");
  }, [persistStore, showToast]);

  const selectChar = useCallback(
    (id: string) => {
      const currStore = storeRef.current;
      if (!currStore.characters.some((c) => c.id === id)) return;
      const nextStore: CharacterStore = { ...currStore, activeId: id };
      storeRef.current = nextStore;
      dispatch({ type: "SET_STORE", store: nextStore });
      dispatch({ type: "SET_CHARS_MODAL_OPEN", open: false });
      persistStore(nextStore);
    },
    [persistStore]
  );

  const duplicateChar = useCallback(
    (id: string) => {
      const currStore = storeRef.current;
      const orig = currStore.characters.find((x) => x.id === id);
      if (!orig) return;
      const copy = S.normalizeCharacter({
        ...structuredClone(orig),
        id: S.generateId(),
        name: `${orig.name} (Cópia)`,
        updatedAt: Date.now(),
      });
      const nextStore: CharacterStore = {
        ...currStore,
        activeId: copy.id,
        characters: [copy, ...currStore.characters],
      };
      storeRef.current = nextStore;
      dispatch({ type: "SET_STORE", store: nextStore });
      persistStore(nextStore);
      showToast("Ficha duplicada!");
    },
    [persistStore, showToast]
  );

  const deleteChar = useCallback(
    (id: string) => {
      const currStore = storeRef.current;
      if (currStore.characters.length <= 1) return;
      const remaining = currStore.characters.filter((x) => x.id !== id);
      const nextActiveId = currStore.activeId === id ? remaining[0].id : currStore.activeId;
      const nextStore: CharacterStore = {
        ...currStore,
        activeId: nextActiveId,
        characters: remaining,
      };
      storeRef.current = nextStore;
      dispatch({ type: "SET_STORE", store: nextStore });
      persistStore(nextStore);
      showToast("Ficha excluída.");
    },
    [persistStore, showToast]
  );

  const exportActiveJson = useCallback(() => {
    const safeName = (activeChar.name || "personagem").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    triggerBlobDownload(
      JSON.stringify(S.exportSingleCharacter(activeChar), null, 2),
      "application/json",
      `${safeName}-dnd5e.json`
    );
    showToast("Ficha exportada em JSON!");
  }, [activeChar, showToast]);

  const exportBackupJson = useCallback(() => {
    const currStore = storeRef.current;
    triggerBlobDownload(
      JSON.stringify(S.exportLibraryBackup(currStore), null, 2),
      "application/json",
      "forja-fichas-backup-dnd5e.json"
    );
    showToast(`Backup completo exportado (${currStore.characters.length} ficha(s))!`);
  }, [showToast]);

  const exportActiveMd = useCallback(() => {
    const md = buildCharacterMarkdown(activeChar, derived);
    const safeName =
      (activeChar.name || "personagem")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "personagem";
    triggerBlobDownload(md, "text/markdown;charset=utf-8", `${safeName}.md`);
    showToast("Ficha exportada em Markdown (.md)!");
  }, [activeChar, derived, showToast]);

  const importJsonFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const validated = S.validateImportPayload(parsed);
          if (!validated.ok) {
            showToast(validated.error, "error");
            return;
          }
          const currStore = storeRef.current;
          if (validated.kind === "backup") {
            const importedChars = validated.characters.map((rawChar) =>
              S.normalizeCharacter({
                ...rawChar,
                id: S.generateId(),
                updatedAt: rawChar.updatedAt || Date.now(),
              })
            );
            const nextStore: CharacterStore = {
              ...currStore,
              characters: [...importedChars, ...currStore.characters],
            };
            storeRef.current = nextStore;
            dispatch({ type: "SET_STORE", store: nextStore });
            persistStore(nextStore);
            const missingAll = IS_OFFICIAL_ONLY
              ? Array.from(
                  new Set(
                    importedChars.flatMap((c) => detectMissingCatalogRefs(c, getData()))
                  )
                )
              : [];
            if (missingAll.length > 0) {
              showToast(
                `Backup importado (${importedChars.length} ficha(s)). Conteúdo ausente na edição oficial: ${missingAll.slice(0, 4).join(", ")}${missingAll.length > 4 ? "…" : ""}.`,
                "error"
              );
            } else {
              showToast(`Backup importado: ${importedChars.length} ficha(s) adicionada(s)!`);
            }
          } else {
            const imported = S.normalizeCharacter({
              ...validated.characters[0],
              id: S.generateId(),
              updatedAt: Date.now(),
            });
            const nextStore: CharacterStore = {
              ...currStore,
              activeId: imported.id,
              characters: [imported, ...currStore.characters],
            };
            storeRef.current = nextStore;
            dispatch({ type: "SET_STORE", store: nextStore });
            dispatch({ type: "SET_STEP", step: 10 });
            persistStore(nextStore);
            const missing = IS_OFFICIAL_ONLY
              ? detectMissingCatalogRefs(imported, getData())
              : [];
            if (missing.length > 0) {
              showToast(
                `Ficha "${imported.name}" importada com aviso: conteúdo ausente na edição oficial (${missing.slice(0, 4).join(", ")}${missing.length > 4 ? "…" : ""}).`,
                "error"
              );
            } else {
              showToast(`Ficha "${imported.name}" importada!`);
            }
          }
        } catch {
          showToast("Arquivo JSON inválido.", "error");
        }
      };
      reader.readAsText(file);
    },
    [persistStore, showToast]
  );

  const toggleLang = useCallback(() => {
    const next = I.toggleLang();
    dispatch({ type: "SET_LANG", lang: next });
    showToast(next === "pt" ? "Idioma alterado para Português (PT-BR)" : "Idioma alterado para Inglês (EN)");
  }, [showToast]);

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      const resolved = isValidTheme(nextTheme) ? nextTheme : "dark";
      dispatch({ type: "SET_THEME", theme: resolved });
      const def = getThemeDefinition(resolved);
      showToast(`Tema ${def.label} ativado`);
    },
    [showToast]
  );

  const toggleTheme = useCallback(() => {
    const next = getOppositeTheme(state.theme);
    dispatch({ type: "SET_THEME", theme: next });
    const def = getThemeDefinition(next);
    showToast(`Tema ${def.label} ativado`);
  }, [state.theme, showToast]);

  const setCharsModalOpen = useCallback((open: boolean) => {
    dispatch({ type: "SET_CHARS_MODAL_OPEN", open });
  }, []);

  const setSummaryDrawerOpen = useCallback((open: boolean) => {
    dispatch({ type: "SET_SUMMARY_DRAWER_OPEN", open });
  }, []);

  const setMobileActionsOpen = useCallback((open: boolean) => {
    dispatch({ type: "SET_MOBILE_ACTIONS_OPEN", open });
  }, []);

  const requestPrint = useCallback(() => {
    if (state.currentStep !== 10) {
      dispatch({ type: "SET_STEP", step: 10 });
      dispatch({ type: "SET_PENDING_PRINT", pending: true });
    } else if (typeof window !== "undefined") {
      window.print();
    }
  }, [state.currentStep]);

  // Sync theme with document & localStorage
  useEffect(() => {
    if (skipSideEffects || typeof document === "undefined") return;
    applyThemeToDocument(state.theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch (err) {
      console.warn("Erro ao salvar preferência de tema:", err);
    }
  }, [state.theme, skipSideEffects]);

  // Sync theme across tabs via storage event
  useEffect(() => {
    if (skipSideEffects || typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      const resolved = resolveStoredTheme(e.newValue);
      dispatch({ type: "SET_THEME", theme: resolved });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [skipSideEffects]);

  // Sync document title
  useEffect(() => {
    if (skipSideEffects || typeof document === "undefined") return;
    const stepDef = WIZARD_STEPS.find((s) => s.id === state.currentStep);
    const stepLabel = stepDef ? stepDef.title : "Forja";
    const charName = activeChar?.name?.trim() || "Novo Personagem";
    document.title = `${stepLabel} · ${charName} | Forja de Fichas — D&D 5e`;
  }, [state.currentStep, activeChar?.name, skipSideEffects]);

  // Lazy load items & spells when required
  useEffect(() => {
    if (skipSideEffects) return;
    const needsItems =
      state.currentStep === 4 ||
      state.currentStep === 7 ||
      state.currentStep === 10 ||
      (activeChar.equipment && activeChar.equipment.length > 0);
    const needsSpells =
      state.currentStep === 8 ||
      state.currentStep === 10 ||
      (activeChar.spells && activeChar.spells.length > 0);

    if (needsItems && !isItemsLoaded() && !pendingLazyItemsRef.current) {
      pendingLazyItemsRef.current = true;
      ensureItemsLoaded()
        .then(() => {
          pendingLazyItemsRef.current = false;
          dispatch({ type: "MARK_CATALOG_LOADED", kind: "items" });
        })
        .catch(() => {
          pendingLazyItemsRef.current = false;
        });
    }

    if (needsSpells && !isSpellsLoaded() && !pendingLazySpellsRef.current) {
      pendingLazySpellsRef.current = true;
      ensureSpellsLoaded()
        .then(() => {
          pendingLazySpellsRef.current = false;
          dispatch({ type: "MARK_CATALOG_LOADED", kind: "spells" });
        })
        .catch(() => {
          pendingLazySpellsRef.current = false;
        });
    }
  }, [state.currentStep, activeChar.equipment, activeChar.spells, skipSideEffects]);

  // Idle preload
  useEffect(() => {
    if (skipSideEffects) return;
    scheduleIdlePreload(() => {
      dispatch({ type: "MARK_CATALOG_LOADED", kind: "both" });
    });
  }, [skipSideEffects]);

  // Pending print after switching to step 10
  useEffect(() => {
    if (skipSideEffects || !state.pendingPrint || state.currentStep !== 10) return;
    const timer = setTimeout(() => {
      dispatch({ type: "SET_PENDING_PRINT", pending: false });
      window.print();
    }, 100);
    return () => clearTimeout(timer);
  }, [state.pendingPrint, state.currentStep, skipSideEffects]);

  const value: AppContextValue = useMemo(
    () => ({
      store: state.store,
      activeChar,
      derived,
      currentStep: state.currentStep,
      lang: state.lang,
      theme: state.theme,
      toasts: state.toasts,
      charsModalOpen: state.charsModalOpen,
      summaryDrawerOpen: state.summaryDrawerOpen,
      mobileActionsOpen: state.mobileActionsOpen,
      catalogVersion: state.catalogVersion,
      itemsLoaded: state.itemsLoaded,
      spellsLoaded: state.spellsLoaded,
      setStep,
      updateActiveChar,
      createNewChar,
      selectChar,
      duplicateChar,
      deleteChar,
      importJsonFile,
      exportActiveJson,
      exportBackupJson,
      exportActiveMd,
      toggleLang,
      setTheme,
      toggleTheme,
      showToast,
      setCharsModalOpen,
      setSummaryDrawerOpen,
      setMobileActionsOpen,
      requestPrint,
    }),
    [
      state.store,
      activeChar,
      derived,
      state.currentStep,
      state.lang,
      state.theme,
      state.toasts,
      state.charsModalOpen,
      state.summaryDrawerOpen,
      state.mobileActionsOpen,
      state.catalogVersion,
      state.itemsLoaded,
      state.spellsLoaded,
      setStep,
      updateActiveChar,
      createNewChar,
      selectChar,
      duplicateChar,
      deleteChar,
      importJsonFile,
      exportActiveJson,
      exportBackupJson,
      exportActiveMd,
      toggleLang,
      setTheme,
      toggleTheme,
      showToast,
      setCharsModalOpen,
      setSummaryDrawerOpen,
      setMobileActionsOpen,
      requestPrint,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp deve ser usado dentro de AppProvider");
  }
  return ctx;
}
