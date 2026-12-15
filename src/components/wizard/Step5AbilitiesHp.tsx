import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { getDuplicateSet } from "../../domain/wizardHelpers";
import type { AbilityKey, AbilityMethod, HpMethod } from "../../types/dnd";
import { InlineWarning } from "../common/InlineWarning";

export function Step5AbilitiesHp() {
  const { activeChar, derived, updateActiveChar, showToast } = useApp();

  const method: AbilityMethod = activeChar.abilityMethod || "pointbuy";
  const spent = R.getPointBuySpent(activeChar.baseAbilities);
  const remaining = 27 - spent;

  const stdVals = R.ABILITY_KEYS.map((k) => String(activeChar.standardAssignments?.[k] ?? ""));
  const stdDups = getDuplicateSet(stdVals.filter(Boolean));
  const rollVals = R.ABILITY_KEYS.map((k) => {
    const v = activeChar.rolledAssignments?.[k];
    return v !== null && v !== undefined && (v as unknown) !== "" ? String(v) : "";
  });
  const rollDups = getDuplicateSet(rollVals.filter(Boolean));

  const usedStdVals = R.ABILITY_KEYS.map((k) => Number(activeChar.standardAssignments?.[k]));
  const usedRollIdx = new Set(
    Object.values(activeChar.rolledAssignments || {})
      .filter((v) => v !== null && v !== undefined && (v as unknown) !== "")
      .map((v) => String(v))
  );

  const hd = derived.cls?.hd || 8;
  const avgPerLvl = Math.floor(hd / 2) + 1;
  const conMod = derived.abilities.con.mod;
  const hpMethod: HpMethod = activeChar.hpMethod === "roll" ? "roll" : "average";
  const levelTimeline = R.getCharacterLevelClassTimeline(activeChar);
  const hitDiceSummary = derived.hitDiceDisplay || `${activeChar.level}d${hd}`;

  const handleStdChange = (k: AbilityKey, newVal: number) => {
    const oldVal = activeChar.standardAssignments[k];
    const swappedWith =
      R.ABILITY_KEYS.find(
        (other) => other !== k && activeChar.standardAssignments[other] === newVal
      ) ?? null;

    updateActiveChar((prev) => {
      const next = { ...prev.standardAssignments };
      for (const other of R.ABILITY_KEYS) {
        if (other !== k && next[other] === newVal) {
          next[other] = prev.standardAssignments[k];
          break;
        }
      }
      next[k] = newVal;
      return { ...prev, standardAssignments: next };
    });

    if (swappedWith && oldVal !== newVal) {
      showToast(`Valor ${newVal} trocado com ${R.ABILITY_LABELS[swappedWith].short}.`);
    }
  };

  const handleRollSelectChange = (k: AbilityKey, newVal: string) => {
    const parsed = newVal === "" ? null : Number(newVal);
    const swappedWith =
      parsed !== null
        ? R.ABILITY_KEYS.find(
            (other) => other !== k && String(activeChar.rolledAssignments[other]) === String(parsed)
          ) ?? null
        : null;

    updateActiveChar((prev) => {
      const next = { ...prev.rolledAssignments };
      if (parsed !== null) {
        for (const other of R.ABILITY_KEYS) {
          if (other !== k && String(next[other]) === String(parsed)) {
            next[other] = prev.rolledAssignments[k];
            break;
          }
        }
      }
      next[k] = parsed;
      return { ...prev, rolledAssignments: next };
    });

    if (swappedWith && parsed !== null) {
      showToast(`Rolagem #${parsed + 1} trocada com ${R.ABILITY_LABELS[swappedWith].short}.`);
    }
  };

  return (
    <>
      <div className="tabs">
        {(
          [
            ["pointbuy", "Point Buy (27 pts)"],
            ["standard", "Standard Array"],
            ["roll", "Rolagem 4d6"],
            ["manual", "Manual"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            className={`tab-btn${method === m ? " active" : ""}`}
            data-ab-method={m}
            onClick={() => updateActiveChar((prev) => ({ ...prev, abilityMethod: m }))}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="panel">
        {method === "pointbuy" && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <div>
              Valores entre <strong>8 e 15</strong>. Orçamento: <strong>27 pontos</strong>.
            </div>
            <div
              className={`badge ${
                remaining < 0 ? "badge-red" : remaining === 0 ? "badge-green" : "badge-gold"
              }`}
            >
              Pontos restantes: {remaining} / 27
            </div>
          </div>
        )}

        {method === "standard" && (
          <>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div>
                Distribua os 6 valores padrão sem repetir: <strong>15, 14, 13, 12, 10, 8</strong>{" "}
                (selecionar um valor em uso troca automaticamente).
              </div>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                id="btn-reset-standard"
                onClick={() =>
                  updateActiveChar((prev) => ({
                    ...prev,
                    standardAssignments: {
                      str: 15,
                      dex: 14,
                      con: 13,
                      int: 12,
                      wis: 10,
                      cha: 8,
                    },
                  }))
                }
              >
                Resetar Padrão
              </button>
            </div>
            {stdDups.size > 0 && (
              <InlineWarning message="Há valores repetidos no Standard Array. Cada atributo deve receber um número único da lista." />
            )}
          </>
        )}

        {method === "roll" && (
          <div style={{ marginBottom: "12px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                marginBottom: "10px",
              }}
            >
              <div>
                Role <strong>4d6 e descarte o menor dado</strong> 6 vezes, depois atribua cada
                resultado abaixo (sem repetir).
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                id="btn-roll-4d6"
                onClick={() => {
                  const pool = Array.from({ length: 6 }, () => R.roll4d6DropLowest()).sort(
                    (a, b) => b.total - a.total
                  );
                  updateActiveChar((prev) => ({
                    ...prev,
                    rolledPool: pool,
                    rolledAssignments: { str: 0, dex: 1, con: 2, int: 3, wis: 4, cha: 5 },
                  }));
                }}
              >
                Rolar 4d6 (6x)
              </button>
            </div>
            {(activeChar.rolledPool || []).length > 0 ? (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {activeChar.rolledPool.map((r, i) => (
                  <div key={i} className="badge badge-gold" style={{ padding: "5px 10px" }}>
                    #{i + 1}: <strong style={{ margin: "0 4px" }}>{r.total}</strong>{" "}
                    <span className="muted">({r.dice.join(", ")})</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">Clique em "Rolar 4d6 (6x)" para gerar seus valores.</p>
            )}
            {rollDups.size > 0 && (
              <InlineWarning message="Uma mesma rolagem foi atribuída a mais de um atributo." />
            )}
          </div>
        )}

        {method === "manual" && (
          <p className="text-secondary" style={{ marginBottom: "12px" }}>
            Insira manualmente os valores base (3 a 20) obtidos na sua mesa.
          </p>
        )}

        <div className="table-scroll" tabIndex={0} role="region" aria-label="Distribuição de atributos">
          <table className="ability-table responsive-stack-table">
            <caption className="visually-hidden">Distribuição e cálculo de atributos</caption>
            <thead>
              <tr>
                <th scope="col">Atributo</th>
                <th scope="col">Valor Base</th>
                <th scope="col">Raça</th>
                <th scope="col">ASI / Talento</th>
                <th scope="col">Total</th>
                <th scope="col">Modificador</th>
              </tr>
            </thead>
            <tbody>
              {R.ABILITY_KEYS.map((k) => {
                const b = derived.abilities[k];
                let inputCell: React.ReactNode = null;

                if (method === "pointbuy") {
                  const v = Number(activeChar.baseAbilities[k] ?? 8);
                  const nextCost =
                    v < 15 ? R.POINT_BUY_COSTS[v + 1] - R.POINT_BUY_COSTS[v] : 0;
                  inputCell = (
                    <div className="stepper-ctrl">
                      <button
                        type="button"
                        data-pb-dec={k}
                        aria-label={`Diminuir ${R.ABILITY_LABELS[k].pt}`}
                        disabled={v <= 8}
                        onClick={() =>
                          updateActiveChar((prev) => ({
                            ...prev,
                            baseAbilities: {
                              ...prev.baseAbilities,
                              [k]: Math.max(8, (Number(prev.baseAbilities[k]) || 8) - 1),
                            },
                          }))
                        }
                      >
                        -
                      </button>
                      <strong style={{ minWidth: "24px", display: "inline-block" }}>{v}</strong>
                      <button
                        type="button"
                        data-pb-inc={k}
                        aria-label={`Aumentar ${R.ABILITY_LABELS[k].pt}`}
                        disabled={v >= 15 || remaining < nextCost}
                        onClick={() =>
                          updateActiveChar((prev) => ({
                            ...prev,
                            baseAbilities: {
                              ...prev.baseAbilities,
                              [k]: Math.min(15, (Number(prev.baseAbilities[k]) || 8) + 1),
                            },
                          }))
                        }
                      >
                        +
                      </button>
                    </div>
                  );
                } else if (method === "standard") {
                  const cur = Number(activeChar.standardAssignments?.[k] ?? 10);
                  inputCell = (
                    <select
                      data-std-select={k}
                      aria-label={`Valor padrão para ${R.ABILITY_LABELS[k].pt}`}
                      className={stdDups.has(String(cur)) ? "select-duplicate" : undefined}
                      style={{ width: "110px" }}
                      value={cur}
                      onChange={(e) => handleStdChange(k, parseInt(e.target.value, 10))}
                    >
                      {R.STANDARD_ARRAY.map((val) => {
                        const takenElsewhere = usedStdVals.includes(val) && cur !== val;
                        return (
                          <option key={val} value={val}>
                            {val}
                            {takenElsewhere ? " (trocar)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  );
                } else if (method === "roll") {
                  const curIdx = activeChar.rolledAssignments?.[k];
                  const pool = activeChar.rolledPool || [];
                  const hasDup =
                    curIdx !== null && curIdx !== undefined && rollDups.has(String(curIdx));
                  inputCell = (
                    <select
                      data-roll-select={k}
                      aria-label={`Rolagem atribuída para ${R.ABILITY_LABELS[k].pt}`}
                      className={hasDup ? "select-duplicate" : undefined}
                      style={{ width: "140px" }}
                      value={curIdx === null || curIdx === undefined ? "" : String(curIdx)}
                      onChange={(e) => handleRollSelectChange(k, e.target.value)}
                    >
                      <option value="">-- Escolher --</option>
                      {pool.map((r, i) => {
                        const taken = usedRollIdx.has(String(i)) && String(curIdx) !== String(i);
                        return (
                          <option key={i} value={String(i)}>
                            #{i + 1}: {r.total}
                            {taken ? " (trocar)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  );
                } else {
                  inputCell = (
                    <input
                      type="number"
                      min={3}
                      max={20}
                      value={b.base}
                      data-manual-ab={k}
                      aria-label={`Valor manual de ${R.ABILITY_LABELS[k].pt}`}
                      style={{ width: "76px", textAlign: "center" }}
                      onChange={(e) => {
                        const val = Math.max(3, Math.min(20, parseInt(e.target.value, 10) || 10));
                        updateActiveChar((prev) => ({
                          ...prev,
                          baseAbilities: { ...prev.baseAbilities, [k]: val },
                        }));
                      }}
                    />
                  );
                }

                return (
                  <tr key={k}>
                    <td className="stack-card-title" data-label="Atributo">
                      <strong>{R.ABILITY_LABELS[k].pt}</strong>{" "}
                      <span className="muted">({R.ABILITY_LABELS[k].short})</span>
                    </td>
                    <td data-label="Valor Base">{inputCell}</td>
                    <td data-label="Raça">
                      {b.race ? <span className="badge badge-blue">+{b.race}</span> : "-"}
                    </td>
                    <td data-label="ASI / Talento">
                      {b.asi ? <span className="badge badge-green">+{b.asi}</span> : "-"}
                    </td>
                    <td data-label="Total">
                      <strong style={{ fontSize: "16px" }}>{b.total}</strong>
                    </td>
                    <td data-label="Modificador">
                      <span className="badge badge-gold" style={{ fontSize: "13px" }}>
                        {R.formatMod(b.mod)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hit Points Panel */}
      <div className="panel">
        <div className="panel-title">
          <span>Pontos de Vida (PV / HP)</span>
          <span className="badge badge-gold">
            PV Máx: {derived.maxHp} (Dados: {hitDiceSummary} • CON {R.formatMod(conMod)})
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "10px",
          }}
        >
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className={`btn btn-sm ${hpMethod === "average" ? "btn-primary" : "btn-secondary"}`}
              data-hp-method="average"
              onClick={() => updateActiveChar((prev) => ({ ...prev, hpMethod: "average" }))}
            >
              Média ({derived.isMulticlass ? "média por classe + CON/nível" : `Padrão: ${avgPerLvl} + CON/nível`})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${hpMethod === "roll" ? "btn-primary" : "btn-secondary"}`}
              data-hp-method="roll"
              onClick={() => updateActiveChar((prev) => ({ ...prev, hpMethod: "roll" }))}
            >
              Rolagem ({derived.isMulticlass ? "dado da classe + CON/nível" : `1d${hd} + CON/nível`})
            </button>
          </div>
          {hpMethod === "roll" && activeChar.level > 1 && (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              id="btn-roll-all-hp"
              onClick={() => {
                updateActiveChar((prev) => {
                  const rolls = { ...(prev.hpRolls || {}) };
                  const tl = R.getCharacterLevelClassTimeline(prev);
                  for (let l = 2; l <= prev.level; l++) {
                    const entryHd = tl[l - 1]?.hd || hd;
                    rolls[String(l)] = R.rollHitDie(entryHd);
                  }
                  return { ...prev, hpRolls: rolls };
                });
                showToast(`Dados de vida (Nv. 2–${activeChar.level}) rolados!`);
              }}
            >
              Rolar Todos (Nv. 2–{activeChar.level})
            </button>
          )}
        </div>

        <p
          className="text-secondary"
          style={{ fontSize: "12px", marginBottom: hpMethod === "roll" ? "10px" : "0" }}
        >
          No <strong>Nível 1</strong>, os PV iniciais são sempre o máximo do dado da 1ª classe (
          <strong>
            {hd} + {R.formatMod(conMod)} = {Math.max(1, hd + conMod)}
          </strong>
          ).{" "}
          {hpMethod === "average" &&
            (derived.isMulticlass
              ? "Do nível 2 em diante, soma-se a média fixa do dado de cada classe + CON."
              : `Do nível 2 em diante, soma-se a média fixa (${avgPerLvl} + CON).`)}
        </p>

        {hpMethod === "roll" &&
          (activeChar.level === 1 ? (
            <p className="muted" style={{ fontSize: "12px" }}>
              A rolagem de dado de vida começa a partir do nível 2.
            </p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(min(100%, 155px),1fr))",
                gap: "8px",
              }}
            >
              {Array.from({ length: activeChar.level - 1 }, (_, i) => i + 2).map((lvl) => {
                const lvlKey = String(lvl);
                const tlEntry = levelTimeline[lvl - 1];
                const lvlHd = tlEntry?.hd || hd;
                const lvlAvg = Math.floor(lvlHd / 2) + 1;
                const val = activeChar.hpRolls?.[lvlKey];
                const effDie = val ? Math.min(lvlHd, Math.max(1, Number(val))) : lvlAvg;
                const gained = Math.max(1, effDie + conMod);
                return (
                  <div
                    key={lvl}
                    style={{
                      background: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "var(--radius-sm)",
                      padding: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "5px",
                        fontSize: "12px",
                      }}
                    >
                      <strong>
                        Nível {lvl}
                        {derived.isMulticlass && tlEntry ? ` (${tlEntry.className} d${lvlHd})` : ""}
                      </strong>
                      <span className="muted">+{gained} PV</span>
                    </div>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <input
                        type="number"
                        min={1}
                        max={lvlHd}
                        placeholder={String(lvlAvg)}
                        value={val ?? ""}
                        data-hp-input-lvl={lvl}
                        aria-label={`Pontos de vida rolados no nível ${lvl}`}
                        style={{ padding: "4px 6px" }}
                        onChange={(e) => {
                          const raw = e.target.value;
                          updateActiveChar((prev) => {
                            const rolls = { ...(prev.hpRolls || {}) };
                            if (raw === "") {
                              delete rolls[lvlKey];
                            } else {
                              rolls[lvlKey] = Math.max(
                                1,
                                Math.min(lvlHd, parseInt(raw, 10) || 1)
                              );
                            }
                            return { ...prev, hpRolls: rolls };
                          });
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        data-hp-roll-lvl={lvl}
                        aria-label={`Rolar 1d${lvlHd} para o nível ${lvl}`}
                        title={`Rolar 1d${lvlHd}`}
                        onClick={() =>
                          updateActiveChar((prev) => ({
                            ...prev,
                            hpRolls: {
                              ...(prev.hpRolls || {}),
                              [lvlKey]: R.rollHitDie(lvlHd),
                            },
                          }))
                        }
                      >
                        🎲
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
      </div>
    </>
  );
}
