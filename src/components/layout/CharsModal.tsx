import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { normSearch } from "../../domain/wizardHelpers";
import * as I from "../../i18n";

type SortMode = "updated_desc" | "name_asc" | "level_desc" | "level_asc";

function formatUpdatedAt(ts: number | undefined): string {
  if (!ts || !Number.isFinite(Number(ts))) return "";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(Number(ts)));
  } catch {
    return "";
  }
}

export function CharsModal() {
  const {
    store,
    charsModalOpen,
    setCharsModalOpen,
    selectChar,
    duplicateChar,
    deleteChar,
    exportBackupJson,
    importJsonFile,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const importBackupRef = useRef<HTMLInputElement>(null);
  const pressedOutsideRef = useRef(false);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("updated_desc");
  const [pendingDeleteCharId, setPendingDeleteCharId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSearchQuery(searchInput), 150);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (charsModalOpen) {
      setPendingDeleteCharId(null);
      if (!dialog.open && typeof dialog.showModal === "function") {
        dialog.showModal();
      }
    } else if (dialog.open && typeof dialog.close === "function") {
      dialog.close();
    }
  }, [charsModalOpen]);

  const filteredChars = useMemo(() => {
    const q = normSearch(searchQuery);
    const list = store.characters.filter((c) => {
      if (!q) return true;
      const r = R.getRaceById(c.raceId);
      const cl = R.getClassById(c.classId);
      const haystack = normSearch(
        [
          c.name || "Sem Nome",
          r ? I.tRaceName(r) : "Sem Raça",
          cl ? I.tClassName(cl) : "Sem Classe",
        ].join(" ")
      );
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      if (sortMode === "name_asc") {
        return (a.name || "Sem Nome").localeCompare(b.name || "Sem Nome", "pt-BR");
      }
      if (sortMode === "level_desc") {
        return (b.level || 1) - (a.level || 1) || (b.updatedAt || 0) - (a.updatedAt || 0);
      }
      if (sortMode === "level_asc") {
        return (a.level || 1) - (b.level || 1) || (b.updatedAt || 0) - (a.updatedAt || 0);
      }
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    return list;
  }, [store.characters, searchQuery, sortMode]);

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      className="chars-dialog no-print"
      id="chars-modal"
      closedby="any"
      aria-labelledby="chars-modal-title"
      onClose={() => {
        setPendingDeleteCharId(null);
        setCharsModalOpen(false);
      }}
      onPointerDown={(e) => {
        if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
          pressedOutsideRef.current = isOutsideDialog(e);
        }
      }}
      onPointerUp={(e) => {
        if (
          typeof HTMLDialogElement !== "undefined" &&
          !("closedBy" in HTMLDialogElement.prototype) &&
          pressedOutsideRef.current &&
          isOutsideDialog(e)
        ) {
          dialogRef.current?.close();
        }
      }}
    >
      <div className="modal-header">
        <h2 id="chars-modal-title">Minhas Fichas Salvas</h2>
        <button
          type="button"
          className="btn-icon"
          id="btn-close-modal"
          aria-label="Fechar"
          autoFocus
          onClick={() => setCharsModalOpen(false)}
        >
          ✕
        </button>
      </div>

      <div className="modal-toolbar">
        <input
          type="search"
          id="chars-search"
          aria-label="Buscar ficha por nome, raça ou classe"
          placeholder="Buscar por nome, raça ou classe..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          id="chars-sort"
          aria-label="Ordenar fichas"
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as SortMode)}
        >
          <option value="updated_desc">Mais recentes</option>
          <option value="name_asc">Nome (A–Z)</option>
          <option value="level_desc">Maior nível</option>
          <option value="level_asc">Menor nível</option>
        </select>
      </div>

      <div className="modal-backup-bar">
        <span className="text-secondary" style={{ fontSize: "12px" }}>
          Backup da biblioteca completa:
        </span>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            id="btn-export-backup"
            onClick={exportBackupJson}
          >
            Exportar Backup
          </button>
          <label
            className="btn btn-sm btn-secondary file-btn"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                importBackupRef.current?.click();
              }
            }}
          >
            Importar Backup
            <input
              ref={importBackupRef}
              type="file"
              id="input-import-backup"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                importJsonFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      <div className="modal-body" id="chars-modal-list">
        {filteredChars.length === 0 ? (
          <p className="muted" style={{ textAlign: "center", padding: "16px 0" }}>
            Nenhuma ficha encontrada para este filtro.
          </p>
        ) : (
          filteredChars.map((c) => {
            const r = R.getRaceById(c.raceId);
            const cl = R.getClassById(c.classId);
            const isActive = c.id === store.activeId;
            const updatedLabel = formatUpdatedAt(c.updatedAt);
            const confirmingDelete = pendingDeleteCharId === c.id;
            return (
              <div className="char-list-item" key={c.id}>
                <div>
                  <strong>{c.name || "Sem Nome"}</strong>
                  {isActive && (
                    <span className="badge badge-gold" style={{ marginLeft: "6px" }}>
                      Ativa
                    </span>
                  )}
                  <div className="text-secondary" style={{ fontSize: "12px" }}>
                    Nível {c.level} • {r ? I.tRaceName(r) : "Sem Raça"} •{" "}
                    {cl ? I.tClassName(cl) : "Sem Classe"}
                    {updatedLabel && (
                      <>
                        {" "}
                        • <span className="muted">Atualizada em {updatedLabel}</span>
                      </>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                  {confirmingDelete ? (
                    <div className="char-delete-confirm">
                      <span>Confirmar exclusão?</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        data-confirm-del-char={c.id}
                        onClick={() => {
                          setPendingDeleteCharId(null);
                          deleteChar(c.id);
                        }}
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        data-cancel-del-char={c.id}
                        onClick={() => setPendingDeleteCharId(null)}
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <>
                      {!isActive && (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          data-load-char={c.id}
                          onClick={() => {
                            setPendingDeleteCharId(null);
                            selectChar(c.id);
                          }}
                        >
                          Abrir
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        data-dup-char={c.id}
                        onClick={() => {
                          setPendingDeleteCharId(null);
                          duplicateChar(c.id);
                        }}
                      >
                        Duplicar
                      </button>
                      {store.characters.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          data-del-char={c.id}
                          onClick={() => setPendingDeleteCharId(c.id)}
                        >
                          Excluir
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </dialog>
  );
}
