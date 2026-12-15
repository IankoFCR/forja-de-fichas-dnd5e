import { Fragment, useState } from "react";
import { useApp } from "../../context/AppContext";
import { parseNumericOverride } from "../../domain/markdown";
import * as R from "../../domain/rules";
import {
  applyDamage,
  applyHealing,
  applyLongRest,
  applyShortRest,
  resetDeathSaves,
  resolveSession,
  rollD20Check,
  rollDamageExpression,
  setCurrentHp,
  setTempHp,
  toggleDeathSave,
  toggleHitDieSpent,
  togglePactSlot,
  toggleSpellSlot,
  type DiceRollResult,
  type RollMode,
} from "../../domain/session";
import {
  formatClassesLabel,
  formatRaceDisplayLabel,
  getSheetRaceTraits,
} from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { CharacterSessionState } from "../../types/dnd";

export function FinalSheet() {
  const { activeChar, derived, updateActiveChar, exportActiveMd, requestPrint } = useApp();
  const [hpDeltaInput, setHpDeltaInput] = useState<string>("");
  const [shortRestOpen, setShortRestOpen] = useState(false);
  const [shortRestDice, setShortRestDice] = useState<Record<number, number>>({});
  const [restNotice, setRestNotice] = useState<string | null>(null);
  const [rollMode, setRollMode] = useState<RollMode>("normal");
  const [rollHistory, setRollHistory] = useState<DiceRollResult[]>([]);

  const pushRoll = (result: DiceRollResult) => {
    setRollHistory((prev) => [result, ...prev].slice(0, 10));
  };

  const handleD20Roll = (label: string, bonus: number) => {
    pushRoll(rollD20Check(label, bonus, rollMode));
  };

  const handleDamageRoll = (label: string, dmgStr: string) => {
    pushRoll(rollDamageExpression(label, dmgStr));
  };

  const onEnterOrSpace = (e: React.KeyboardEvent, fn: () => void) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };

  const session = resolveSession(activeChar.session, derived.maxHp);
  const updateSession = (updater: (prev: CharacterSessionState) => CharacterSessionState) => {
    updateActiveChar((prev) => ({
      ...prev,
      session: updater(prev.session ?? session),
    }));
  };

  const sc = derived.spellcasting;
  const allSpells = R.getData().spells;
  const selectedSpells = allSpells.filter((sp) => (activeChar.spells || []).includes(sp.id));
  const raceCantrip = derived.raceCantrip;
  const raceSpellSet = new Set(raceCantrip ? [raceCantrip.id] : []);
  const displayedSpells =
    raceCantrip && !selectedSpells.some((sp) => sp.id === raceCantrip.id)
      ? [...selectedSpells, raceCantrip]
      : selectedSpells;
  const bonusSpellSet = new Set(activeChar.bonusSpells || []);

  const classDisplay = derived.cls ? I.tClassName(derived.cls) : "Sem Classe";
  const classLabel = formatClassesLabel(derived, activeChar.level, "Sem Classe");
  const acInfo = derived.ancestryCulture;
  const raceDisplay = formatRaceDisplayLabel(activeChar, derived, "-");
  const bgDisplay = derived.bg ? I.tBgName(derived.bg) : "-";
  const bgFeat = derived.bg?.feature ? I.tBgFeature(derived.bg.feature) : null;

  const langs = [
    ...(derived.race?.languages?.fixed || []),
    ...(derived.bg?.languagesFixed || []),
    ...R.getSubclassChoiceLanguages(derived.subclassChoices, activeChar.level),
    ...(activeChar.languages || []),
    ...(activeChar.extraLanguages || []),
  ].filter(Boolean);
  const uniqueLangs = [...new Set(langs.length ? langs : ["Common"])].map((l) => I.tLanguage(l));

  const raceTool = R.getResolvedRaceTool(activeChar, derived.race);
  const tools = [
    ...(raceTool ? [raceTool] : []),
    ...R.getFixedTools(derived.classes?.length ? derived.classes : derived.cls, derived.bg),
    ...(activeChar.toolProficiencies || []),
    ...(activeChar.extraTools || []),
  ].filter(Boolean);
  const uniqueTools = [...new Set(tools)];

  const hasAnyNotes = Boolean(
    activeChar.notes.personality ||
      activeChar.notes.ideals ||
      activeChar.notes.bonds ||
      activeChar.notes.flaws ||
      activeChar.notes.appearance ||
      activeChar.notes.backstory
  );

  return (
    <>
      <div className="sheet-toolbar no-print">
        <div className="sheet-toolbar-overrides">
          <label className="sheet-override-field">
            <span className="text-secondary">PV Máx (override):</span>
            <input
              type="number"
              id="sheet-hp-override"
              placeholder={String(derived.maxHp)}
              value={activeChar.hpOverride ?? ""}
              onChange={(e) => {
                const val = parseNumericOverride(e.target.value);
                updateActiveChar((prev) => ({ ...prev, hpOverride: val }));
              }}
            />
          </label>
          <label className="sheet-override-field">
            <span className="text-secondary">CA (override):</span>
            <input
              type="number"
              id="sheet-ac-override"
              placeholder={String(derived.ac)}
              value={activeChar.acOverride ?? ""}
              onChange={(e) => {
                const val = parseNumericOverride(e.target.value);
                updateActiveChar((prev) => ({ ...prev, acOverride: val }));
              }}
            />
          </label>
        </div>
        <div className="sheet-toolbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            id="btn-short-rest"
            onClick={() => {
              setShortRestDice({});
              setShortRestOpen((open) => !open);
              setRestNotice(null);
            }}
          >
            Descanso Curto
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            id="btn-long-rest"
            onClick={() => {
              updateSession((prev) => applyLongRest(prev, derived));
              setShortRestOpen(false);
              setRestNotice("Descanso longo concluído: PV, espaços de magia e recursos restaurados.");
            }}
          >
            Descanso Longo
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            id="btn-sheet-export-md"
            onClick={exportActiveMd}
          >
            Exportar MD
          </button>
          <button
            type="button"
            className="btn btn-primary"
            id="btn-sheet-print"
            onClick={requestPrint}
          >
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>

      {restNotice && (
        <div className="session-notice no-print" role="status">
          <span>{restNotice}</span>
          <button
            type="button"
            className="session-notice-close"
            onClick={() => setRestNotice(null)}
            aria-label="Fechar aviso"
          >
            ×
          </button>
        </div>
      )}

      {shortRestOpen && (
        <div className="short-rest-panel no-print" data-short-rest-panel>
          <div className="short-rest-header">
            <strong>Descanso Curto</strong>
            <span className="text-secondary" style={{ fontSize: "12px" }}>
              Escolha quantos Dados de Vida gastar (CON {R.formatMod(derived.abilities.con.mod)} por dado). Pact Slots são restaurados automaticamente.
            </span>
          </div>
          <div className="short-rest-pools">
            {derived.hitDice.map((pool) => {
              const spent = Math.min(pool.count, session.hitDiceSpent[String(pool.hd)] || 0);
              const available = Math.max(0, pool.count - spent);
              const chosen = Math.min(available, shortRestDice[pool.hd] || 0);
              return (
                <div className="short-rest-pool" key={pool.hd}>
                  <span>
                    <strong>d{pool.hd}</strong>{" "}
                    <span className="muted">({available}/{pool.count} disp.)</span>
                  </span>
                  <div className="session-stepper">
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      disabled={chosen <= 0}
                      onClick={() =>
                        setShortRestDice((prev) => ({
                          ...prev,
                          [pool.hd]: Math.max(0, chosen - 1),
                        }))
                      }
                    >
                      -
                    </button>
                    <span className="session-stepper-val">{chosen}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      disabled={chosen >= available}
                      onClick={() =>
                        setShortRestDice((prev) => ({
                          ...prev,
                          [pool.hd]: Math.min(available, chosen + 1),
                        }))
                      }
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="short-rest-actions">
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => setShortRestOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              id="btn-confirm-short-rest"
              onClick={() => {
                const outcome = applyShortRest(session, derived, shortRestDice);
                updateSession(() => outcome.session);
                setShortRestOpen(false);
                const rollsTxt = outcome.rollsDetail.length
                  ? ` (rolagens: ${outcome.rollsDetail.map((r) => `${r.roll}${r.conMod >= 0 ? `+${r.conMod}` : r.conMod}=${r.healed}`).join(", ")})`
                  : "";
                setRestNotice(
                  `Descanso curto: +${outcome.hpRecovered} PV recuperados${rollsTxt}${sc.pact ? " • Pact Slots restaurados" : ""}.`
                );
              }}
            >
              Aplicar Descanso Curto
            </button>
          </div>
        </div>
      )}

      <div className="dice-roller-panel no-print" data-dice-roller>
        <div className="dice-roller-header">
          <div className="dice-roller-title-group">
            <strong>Rolador de Dados</strong>
            <span className="text-secondary" style={{ fontSize: "12px" }}>
              Clique em atributos, salvaguardas, perícias, iniciativa ou ataques
            </span>
          </div>
          <div className="dice-roller-controls">
            <div className="dice-mode-group" role="group" aria-label="Modo de rolagem">
              {(
                [
                  ["normal", "Normal"],
                  ["advantage", "Vantagem"],
                  ["disadvantage", "Desvantagem"],
                ] as const
              ).map(([modeKey, modeLbl]) => (
                <button
                  key={modeKey}
                  type="button"
                  className={`btn btn-xs ${rollMode === modeKey ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setRollMode(modeKey)}
                >
                  {modeLbl}
                </button>
              ))}
            </div>
            {rollHistory.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => setRollHistory([])}
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {rollHistory.length > 0 && (
          <div className="dice-roller-results">
            {(() => {
              const latest = rollHistory[0];
              const modeTag =
                latest.mode === "advantage"
                  ? "Vantagem"
                  : latest.mode === "disadvantage"
                    ? "Desvantagem"
                    : "";
              const breakdown =
                latest.kind === "d20"
                  ? `d20 [${(latest.d20Rolls || []).join(", ")}]${
                      latest.d20Rolls && latest.d20Rolls.length > 1 ? ` → ${latest.chosenD20}` : ""
                    } ${latest.modifier !== undefined ? R.formatMod(latest.modifier) : ""}`
                  : `${latest.formula || ""} [${(latest.diceRolls || []).join(", ")}]`;
              return (
                <div
                  className={`dice-latest-roll${latest.isCrit ? " roll-crit" : ""}${
                    latest.isFumble ? " roll-fumble" : ""
                  }`}
                >
                  <div className="dice-latest-meta">
                    <strong>{latest.label}</strong>
                    {modeTag && <span className="badge badge-gold">{modeTag}</span>}
                    {latest.isCrit && <span className="badge badge-gold">Crítico! (20)</span>}
                    {latest.isFumble && <span className="badge badge-red">Falha Crítica (1)</span>}
                    <span className="muted" style={{ fontSize: "12px" }}>
                      {breakdown}
                    </span>
                  </div>
                  <div className="dice-latest-total">{latest.total}</div>
                </div>
              );
            })()}
            {rollHistory.length > 1 && (
              <div className="dice-history-list">
                {rollHistory.slice(1).map((item) => (
                  <span className="dice-history-chip" key={item.id}>
                    <strong>{item.label}:</strong> {item.total}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <section className="printable-sheet">
        {/* Header Banner */}
        <div className="sheet-banner">
          <div>
            <div className="sheet-name">{activeChar.name || "Sem Nome"}</div>
            <div className="text-secondary" style={{ fontSize: "13px" }}>
              Nível {activeChar.level} {derived.race ? raceDisplay : "Sem Raça"} • {classLabel}
            </div>
          </div>
          <div className="sheet-meta-grid">
            <div className="sheet-meta-cell">
              <div className="lbl">Classe &amp; Nível</div>
              <div className="val">
                {classLabel} ({activeChar.level})
              </div>
            </div>
            <div className="sheet-meta-cell">
              <div className="lbl">Antecedente</div>
              <div className="val">{bgDisplay}</div>
            </div>
            <div className="sheet-meta-cell">
              <div className="lbl">Raça</div>
              <div className="val">{raceDisplay}</div>
            </div>
            <div className="sheet-meta-cell">
              <div className="lbl">Alinhamento</div>
              <div className="val">{I.tAlignment(activeChar.alignment)}</div>
            </div>
            <div className="sheet-meta-cell">
              <div className="lbl">Jogador</div>
              <div className="val">{activeChar.playerName || "-"}</div>
            </div>
            <div className="sheet-meta-cell">
              <div className="lbl">Bônus de Proficiência</div>
              <div className="val">{R.formatMod(derived.profBonus)}</div>
            </div>
          </div>
        </div>

        {/* 3-Column Sheet Grid */}
        <div className="sheet-columns">
          {/* Column 1: Abilities, Saves, Skills */}
          <div>
            <div className="sheet-abilities-col">
              {R.ABILITY_KEYS.map((k) => {
                const ab = derived.abilities[k];
                const lbl = R.ABILITY_LABELS[k].pt;
                return (
                  <div
                    className="sheet-ab-box rollable-box"
                    key={k}
                    role="button"
                    tabIndex={0}
                    title={`Rolar teste de ${lbl} (${R.formatMod(ab.mod)})`}
                    onClick={() => handleD20Roll(`Teste: ${lbl}`, ab.mod)}
                    onKeyDown={(e) => onEnterOrSpace(e, () => handleD20Roll(`Teste: ${lbl}`, ab.mod))}
                  >
                    <div className="lbl">{lbl}</div>
                    <div className="mod">{R.formatMod(ab.mod)}</div>
                    <div className="score">{ab.total}</div>
                  </div>
                );
              })}
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Salvaguardas (Saving Throws)</div>
              {R.ABILITY_KEYS.map((k) => {
                const sv = derived.saves[k];
                const lbl = R.ABILITY_LABELS[k].pt;
                return (
                  <div
                    className="sheet-line-row rollable-row"
                    key={k}
                    role="button"
                    tabIndex={0}
                    title={`Rolar salvaguarda de ${lbl} (${R.formatMod(sv.bonus)})`}
                    onClick={() => handleD20Roll(`Salvaguarda: ${lbl}`, sv.bonus)}
                    onKeyDown={(e) =>
                      onEnterOrSpace(e, () => handleD20Roll(`Salvaguarda: ${lbl}`, sv.bonus))
                    }
                  >
                    <span>
                      <span
                        className={`prof-dot${sv.proficient ? " filled" : ""}`}
                        aria-hidden="true"
                      />
                      <span className="visually-hidden">
                        {sv.proficient ? "Proficiente" : "Não proficiente"} —{" "}
                      </span>
                      {lbl} ({R.ABILITY_LABELS[k].short})
                    </span>
                    <strong>{R.formatMod(sv.bonus)}</strong>
                  </div>
                );
              })}
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Perícias (Skills)</div>
              {derived.skills.list.map((sk) => (
                <div
                  className="sheet-line-row rollable-row"
                  key={sk.key}
                  role="button"
                  tabIndex={0}
                  title={`Rolar ${sk.pt} (${R.formatMod(sk.bonus)})`}
                  onClick={() => handleD20Roll(`Perícia: ${sk.pt}`, sk.bonus)}
                  onKeyDown={(e) =>
                    onEnterOrSpace(e, () => handleD20Roll(`Perícia: ${sk.pt}`, sk.bonus))
                  }
                >
                  <span>
                    <span
                      className={`prof-dot${
                        sk.expertise ? " double" : sk.proficient ? " filled" : ""
                      }`}
                      aria-hidden="true"
                    />
                    <span className="visually-hidden">
                      {sk.expertise
                        ? "Especialização"
                        : sk.proficient
                          ? "Proficiente"
                          : "Não proficiente"}{" "}
                      —{" "}
                    </span>
                    {sk.pt}{" "}
                    <span className="muted">({R.ABILITY_LABELS[sk.ability].short})</span>
                  </span>
                  <strong>{R.formatMod(sk.bonus)}</strong>
                </div>
              ))}
              <div
                className="sheet-line-row"
                style={{
                  marginTop: "6px",
                  borderTop: "1px solid var(--border-subtle)",
                  paddingTop: "6px",
                }}
              >
                <span>Percepção Passiva</span>
                <strong>{derived.skills.passivePerception}</strong>
              </div>
            </div>
          </div>

          {/* Column 2: Combat, Attacks, Equipment, Proficiencies */}
          <div>
            <div className="combat-stats-row">
              <div className="combat-pill">
                <div className="val">{derived.ac}</div>
                <div className="lbl">Classe Armadura</div>
              </div>
              <div
                className="combat-pill rollable-box"
                role="button"
                tabIndex={0}
                title={`Rolar Iniciativa (${R.formatMod(derived.initiative)})`}
                onClick={() => handleD20Roll("Iniciativa", derived.initiative)}
                onKeyDown={(e) =>
                  onEnterOrSpace(e, () => handleD20Roll("Iniciativa", derived.initiative))
                }
              >
                <div className="val">{R.formatMod(derived.initiative)}</div>
                <div className="lbl">Iniciativa</div>
              </div>
              <div className="combat-pill">
                <div className="val">{I.tSpeedNum(derived.speed)}</div>
                <div className="lbl">Desloc.</div>
              </div>
              <div className="combat-pill">
                <div className="val">{derived.maxHp}</div>
                <div className="lbl">PV Máx</div>
              </div>
            </div>

            <div className="sheet-box session-box no-print" data-session-vitality>
              <div className="sheet-box-title">Sessão: Vitalidade &amp; Combate</div>
              <div className="session-hp-grid">
                <div className="session-hp-block">
                  <label className="session-lbl" htmlFor="session-current-hp">
                    PV Atuais
                  </label>
                  <div className="session-hp-input-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      aria-label="Reduzir 1 PV"
                      onClick={() => updateSession((prev) => applyDamage(prev, derived.maxHp, 1))}
                    >
                      -1
                    </button>
                    <input
                      id="session-current-hp"
                      type="number"
                      min={0}
                      max={derived.maxHp}
                      value={session.effectiveHp}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          updateSession((prev) => setCurrentHp(prev, derived.maxHp, v));
                        }
                      }}
                    />
                    <span className="muted">/ {derived.maxHp}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      aria-label="Aumentar 1 PV"
                      onClick={() => updateSession((prev) => applyHealing(prev, derived.maxHp, 1))}
                    >
                      +1
                    </button>
                  </div>
                </div>

                <div className="session-hp-block">
                  <label className="session-lbl" htmlFor="session-temp-hp">
                    PV Temporários
                  </label>
                  <div className="session-hp-input-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      aria-label="Reduzir 1 PV temporário"
                      onClick={() =>
                        updateSession((prev) =>
                          setTempHp(prev, derived.maxHp, Math.max(0, session.tempHp - 1))
                        )
                      }
                    >
                      -1
                    </button>
                    <input
                      id="session-temp-hp"
                      type="number"
                      min={0}
                      value={session.tempHp}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v)) {
                          updateSession((prev) => setTempHp(prev, derived.maxHp, v));
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      aria-label="Aumentar 1 PV temporário"
                      onClick={() =>
                        updateSession((prev) => setTempHp(prev, derived.maxHp, session.tempHp + 1))
                      }
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>

              <div className="session-delta-row">
                <input
                  type="number"
                  min={1}
                  placeholder="Valor (dano ou cura)"
                  aria-label="Valor de dano ou cura"
                  value={hpDeltaInput}
                  onChange={(e) => setHpDeltaInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-xs"
                  id="btn-apply-damage"
                  onClick={() => {
                    const amt = Math.floor(Number(hpDeltaInput) || 0);
                    if (amt > 0) {
                      updateSession((prev) => applyDamage(prev, derived.maxHp, amt));
                      setHpDeltaInput("");
                    }
                  }}
                >
                  Dano
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  id="btn-apply-heal"
                  onClick={() => {
                    const amt = Math.floor(Number(hpDeltaInput) || 0);
                    if (amt > 0) {
                      updateSession((prev) => applyHealing(prev, derived.maxHp, amt));
                      setHpDeltaInput("");
                    }
                  }}
                >
                  Cura
                </button>
              </div>

              <div className="session-subrow">
                <span className="session-lbl">Dados de Vida gastos:</span>
                <div className="session-hd-list">
                  {derived.hitDice.map((pool) => {
                    const spent = Math.min(pool.count, session.hitDiceSpent[String(pool.hd)] || 0);
                    return (
                      <div className="session-hd-pool" key={pool.hd}>
                        <span className="session-hd-tag">
                          d{pool.hd} ({pool.count - spent}/{pool.count})
                        </span>
                        <div className="session-checks">
                          {Array.from({ length: pool.count }, (_, idx) => {
                            const dieIndex = idx + 1;
                            const isSpent = spent >= dieIndex;
                            return (
                              <label className="session-check-hit" key={dieIndex}>
                                <input
                                  type="checkbox"
                                  checked={isSpent}
                                  aria-label={`Dado de Vida d${pool.hd} #${dieIndex}`}
                                  onChange={() =>
                                    updateSession((prev) =>
                                      toggleHitDieSpent(
                                        prev,
                                        derived.maxHp,
                                        pool.hd,
                                        dieIndex,
                                        pool.count
                                      )
                                    )
                                  }
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="session-subrow session-death-saves">
                <div className="session-death-group">
                  <span className="session-lbl">Sucessos:</span>
                  <div className="session-checks">
                    {[1, 2, 3].map((idx) => (
                      <label className="session-check-hit" key={idx}>
                        <input
                          type="checkbox"
                          className="death-check success"
                          checked={session.deathSaves.successes >= idx}
                          aria-label={`Teste contra morte sucesso ${idx}`}
                          onChange={() =>
                            updateSession((prev) =>
                              toggleDeathSave(prev, derived.maxHp, "successes", idx)
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
                <div className="session-death-group">
                  <span className="session-lbl">Falhas:</span>
                  <div className="session-checks">
                    {[1, 2, 3].map((idx) => (
                      <label className="session-check-hit" key={idx}>
                        <input
                          type="checkbox"
                          className="death-check failure"
                          checked={session.deathSaves.failures >= idx}
                          aria-label={`Teste contra morte falha ${idx}`}
                          onChange={() =>
                            updateSession((prev) =>
                              toggleDeathSave(prev, derived.maxHp, "failures", idx)
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
                {(session.deathSaves.successes > 0 || session.deathSaves.failures > 0) && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={() => updateSession((prev) => resetDeathSaves(prev, derived.maxHp))}
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Dados de Vida &amp; Recursos</div>
              <div className="sheet-line-row">
                <span>Dados de Vida</span>
                <strong>
                  {derived.hitDiceDisplay || `${activeChar.level}d${derived.cls?.hd || 8}`}
                </strong>
              </div>
              <div className="sheet-line-row">
                <span>Deslocamento</span>
                <strong>{I.tSpeed(derived.speedText)}</strong>
              </div>
              {Boolean(derived.darkvision) && (
                <div className="sheet-line-row">
                  <span>Visão no Escuro</span>
                  <strong>{I.tSpeedNum(derived.darkvision)}</strong>
                </div>
              )}
              {Boolean(derived.resistances.length) && (
                <div className="sheet-line-row">
                  <span>Resistências</span>
                  <strong>
                    {derived.resistances.map((r) => I.tResistance(r)).join(", ")}
                  </strong>
                </div>
              )}
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Ataques &amp; Armas</div>
              {derived.weapons.length === 0 ? (
                <div className="muted" style={{ fontSize: "12px" }}>
                  Nenhuma arma no inventário.
                </div>
              ) : (
                <div className="table-scroll" tabIndex={0} role="region" aria-label="Ataques e armas">
                  <table className="list-table responsive-stack-table">
                    <caption className="visually-hidden">Ataques e Conjuração</caption>
                    <thead>
                      <tr>
                        <th scope="col">Arma</th>
                        <th scope="col">Acerto</th>
                        <th scope="col">Dano</th>
                        <th scope="col">Maestria</th>
                      </tr>
                    </thead>
                    <tbody>
                      {derived.weapons.map((w) => {
                        const masteryDesc = w.masteryName
                          ? R.WEAPON_MASTERY_DESCRIPTIONS[w.masteryName] || ""
                          : "";
                        const matEff = R.resolveItemMaterialEffects(w, activeChar.sourceFilter);
                        return (
                          <tr key={w.uid || w.id}>
                            <td className="stack-card-title" data-label="Arma">
                              <strong>{I.tItem(w).name}</strong>
                              {!w.equipped && <span className="muted"> (guardada)</span>}
                              {matEff && (
                                <div
                                  className="muted"
                                  style={{ fontSize: "10.5px" }}
                                  title={matEff.effectSummaries.join(" | ")}
                                >
                                  ⚒ {R.formatMaterialNamesLabel(matEff.materials)} ({R.formatMod(matEff.modifier)})
                                </div>
                              )}
                            </td>
                            <td data-label="Acerto">
                              <button
                                type="button"
                                className="rollable-inline-btn"
                                title={`Rolar ataque com ${I.tItem(w).name}`}
                                onClick={() =>
                                  handleD20Roll(`Ataque: ${I.tItem(w).name}`, w.attack.hitBonus)
                                }
                              >
                                <strong>{R.formatMod(w.attack.hitBonus)}</strong>
                              </button>
                            </td>
                            <td data-label="Dano">
                              {w.attack.dmgStr && w.attack.dmgStr !== "-" ? (
                                <button
                                  type="button"
                                  className="rollable-inline-btn"
                                  title={`Rolar dano de ${I.tItem(w).name}`}
                                  onClick={() =>
                                    handleDamageRoll(`Dano: ${I.tItem(w).name}`, w.attack.dmgStr)
                                  }
                                >
                                  {w.attack.dmgStr}
                                </button>
                              ) : (
                                w.attack.dmgStr
                              )}
                            </td>
                            <td data-label="Maestria">
                              {w.masteryActive && w.masteryName ? (
                                <span
                                  className="badge badge-gold"
                                  style={{ fontSize: "10.5px" }}
                                  title={masteryDesc}
                                >
                                  {w.masteryName}
                                </span>
                              ) : w.masteryName ? (
                                <span
                                  className="muted"
                                  style={{ fontSize: "11px" }}
                                  title={masteryDesc}
                                >
                                  {w.masteryName}
                                </span>
                              ) : (
                                <span className="muted">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Equipamento &amp; Moedas</div>
              <div style={{ fontSize: "12px", marginBottom: "8px" }}>
                {activeChar.equipment.length === 0 ? (
                  <span className="muted">Inventário vazio.</span>
                ) : (
                  activeChar.equipment
                    .map((e) => {
                      const matEff = R.resolveItemMaterialEffects(e, activeChar.sourceFilter);
                      const matTag = matEff
                        ? ` [${R.formatMaterialNamesLabel(matEff.materials)}]`
                        : "";
                      return `${e.qty > 1 ? `${e.qty}x ` : ""}${I.tItem(e).name}${matTag}${
                        e.equipped ? " (Eq)" : ""
                      }${e.attunement && e.attuned ? " (Sint)" : ""}`;
                    })
                    .join(", ")
                )}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  borderTop: "1px solid var(--border-subtle)",
                  paddingTop: "6px",
                }}
              >
                <strong>Moedas:</strong>{" "}
                {(["pp", "gp", "ep", "sp", "cp"] as const)
                  .map((c) => `${activeChar.currency?.[c] || 0} ${c.toUpperCase()}`)
                  .join(" • ")}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  borderTop: "1px solid var(--border-subtle)",
                  paddingTop: "6px",
                  marginTop: "6px",
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "6px",
                }}
                data-sheet-encumbrance
              >
                <span>
                  <strong>Carga:</strong>{" "}
                  {R.formatWeight(derived.encumbrance.totalWeightLb)} /{" "}
                  {R.formatWeight(derived.encumbrance.capacityLb)}
                  {derived.encumbrance.isOverencumbered && (
                    <span
                      className="badge badge-red"
                      style={{ fontSize: "10px", marginLeft: "6px" }}
                    >
                      Sobrecarga
                    </span>
                  )}
                </span>
                {(derived.attunement.count > 0 ||
                  activeChar.equipment.some((e) => Boolean(e.attunement))) && (
                  <span data-sheet-attunement>
                    <strong>Sintonização:</strong>{" "}
                    <span
                      className={derived.attunement.isOverLimit ? "badge badge-red" : undefined}
                      style={derived.attunement.isOverLimit ? { fontSize: "10px" } : undefined}
                    >
                      {derived.attunement.count} / {derived.attunement.limit}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Proficiências &amp; Idiomas</div>
              <div style={{ fontSize: "12px" }}>
                <div>
                  <strong>Armaduras:</strong>{" "}
                  {I.tProfList(derived.armorProficiencies).join(", ") || "-"}
                </div>
                <div>
                  <strong>Armas:</strong>{" "}
                  {I.tProfList(derived.weaponProficiencies).join(", ") || "-"}
                </div>
                <div>
                  <strong>Ferramentas:</strong> {uniqueTools.join(", ") || "-"}
                </div>
                <div>
                  <strong>Idiomas:</strong> {uniqueLangs.join(", ")}
                </div>
                {derived.weaponMastery?.weapons?.length > 0 && (
                  <div style={{ marginTop: "4px" }}>
                    <strong>
                      Maestrias de Armas ({derived.weaponMastery.weapons.length}/
                      {derived.weaponMastery.maxCount}):
                    </strong>{" "}
                    {derived.weaponMastery.weapons.map((w, idx) => (
                      <Fragment key={w.id}>
                        {idx > 0 && ", "}
                        <span
                          title={w.mastery ? R.WEAPON_MASTERY_DESCRIPTIONS[w.mastery] || "" : ""}
                        >
                          {I.tItem(w).name} (<em>{w.mastery}</em>)
                        </span>
                      </Fragment>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Column 3: Features, Feats, Spells, Notes */}
          <div>
            <div className="sheet-box">
              <div className="sheet-box-title">Traços Raciais &amp; Habilidades</div>
              {acInfo?.enabled ? (
                <>
                  {acInfo.ancestryTraits.map((entry, idx) => {
                    const trOut = I.tRaceTrait(entry.trait);
                    return (
                      <div className="trait-item" key={`ac-anc-${entry.key}-${idx}`}>
                        <h4>
                          {trOut.name}{" "}
                          <span className="muted">({entry.originLabel} • Ancestralidade)</span>
                        </h4>
                        <div className="trait-text">{trOut.text}</div>
                      </div>
                    );
                  })}
                  {acInfo.cultureTraits.map((entry, idx) => {
                    const trOut = I.tRaceTrait(entry.trait);
                    return (
                      <div className="trait-item" key={`ac-cult-${entry.key}-${idx}`}>
                        <h4>
                          {trOut.name}{" "}
                          <span className="muted">({entry.originLabel} • Cultura)</span>
                        </h4>
                        <div className="trait-text">{trOut.text}</div>
                      </div>
                    );
                  })}
                </>
              ) : (
                getSheetRaceTraits(derived.race).map((entry, idx) => {
                  const trOut = I.tRaceTrait(entry.trait);
                  return (
                    <div
                      className="trait-item"
                      key={`rt-${entry.trait.name}-${idx}`}
                      data-race-trait-origin={entry.isSubraceOrigin ? "subrace" : "base"}
                    >
                      <h4>
                        {trOut.name} <span className="muted">({entry.originLabel})</span>
                      </h4>
                      <div className="trait-text">{trOut.text}</div>
                    </div>
                  );
                })
              )}
              {derived.features.map((f, idx) => {
                const fOut = I.tClassFeature(f);
                const dc = f.classId
                  ? (derived.classes || []).find((c) => c.cls.id === f.classId)
                  : derived.classes?.[0];
                const srcLbl =
                  f.isSubclass && dc?.subclass
                    ? I.tSubclassName(dc.subclass)
                    : dc
                      ? I.tClassName(dc.cls)
                      : f.isSubclass && derived.subclass
                        ? I.tSubclassName(derived.subclass)
                        : classDisplay;
                return (
                  <div className="trait-item" key={`cf-${f.classId || "c"}-${f.level}-${f.name}-${idx}`}>
                    <h4>
                      Nv.{f.level} {fOut.name} <span className="muted">({srcLbl})</span>
                    </h4>
                    {fOut.text && <div className="trait-text">{fOut.text}</div>}
                  </div>
                );
              })}
              {derived.feats.map((f) => {
                const featOut = I.tFeat(f.feat);
                return (
                  <div className="trait-item" key={`feat-${f.source || "cls"}-${f.level}-${f.feat.id}`}>
                    <h4>
                      {f.source === "race" ? "Talento (Raça)" : `Talento (Nv.${f.level})`}: {featOut.name}
                    </h4>
                    <div className="trait-text">{featOut.description}</div>
                  </div>
                );
              })}
              {bgFeat?.name && (
                <div className="trait-item">
                  <h4>Antecedente: {bgFeat.name}</h4>
                  <div className="trait-text">{bgFeat.text}</div>
                </div>
              )}
            </div>

            {(sc.enabled || displayedSpells.length > 0) && (
              <div className="sheet-box">
                <div className="sheet-box-title">Conjuração &amp; Magias</div>
                {sc.enabled && (
                  <>
                    {(sc.casters || []).length > 1 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginBottom: "8px", fontSize: "12px" }}>
                        {(sc.casters || []).map((c) => {
                          const clsObj = R.getClassById(c.classId);
                          return (
                            <div key={c.classId} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                              <strong>{clsObj ? I.tClassName(clsObj) : c.className}:</strong>
                              <span>
                                <strong>Atributo:</strong>{" "}
                                {R.ABILITY_LABELS[c.ability]?.short || c.ability.toUpperCase()}
                              </span>
                              <span>
                                <strong>CD:</strong> {c.saveDC}
                              </span>
                              <span>
                                <strong>Ataque:</strong> {R.formatMod(c.attackBonus)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          gap: "12px",
                          marginBottom: "8px",
                          fontSize: "12px",
                          flexWrap: "wrap",
                        }}
                      >
                        <span>
                          <strong>Atributo:</strong>{" "}
                          {sc.ability
                            ? R.ABILITY_LABELS[sc.ability]?.short || sc.ability.toUpperCase()
                            : "-"}
                        </span>
                        <span>
                          <strong>CD:</strong> {sc.saveDC}
                        </span>
                        <span>
                          <strong>Ataque:</strong>{" "}
                          {sc.attackBonus !== null ? R.formatMod(sc.attackBonus) : "-"}
                        </span>
                      </div>
                    )}
                    <div
                      style={{ fontSize: "11.5px", marginBottom: "8px" }}
                      className="text-secondary"
                    >
                      {sc.pact && (
                        <>
                          <strong>Pact Slots:</strong> {sc.pact.slots}x (Nv.{sc.pact.slotLevel}){" "}
                        </>
                      )}
                      {sc.slots
                        .map((cnt, i) => (cnt > 0 ? `[${i + 1}º: ${cnt}]` : ""))
                        .filter(Boolean)
                        .join(" ")}
                    </div>
                    {(sc.pact || sc.slots.some((cnt) => cnt > 0)) && (
                      <div className="session-slots-panel no-print" data-session-spell-slots>
                        <div className="session-lbl" style={{ marginBottom: "4px" }}>
                          Espaços gastos (sessão):
                        </div>
                        {sc.pact && (
                          <div className="session-slot-row">
                            <span>
                              Pact (Nv.{sc.pact.slotLevel})
                            </span>
                            <div className="session-checks">
                              {Array.from({ length: sc.pact.slots }, (_, idx) => {
                                const slotIdx = idx + 1;
                                const isSpent = (session.pactSlotsSpent || 0) >= slotIdx;
                                return (
                                  <label className="session-check-hit" key={slotIdx}>
                                    <input
                                      type="checkbox"
                                      checked={isSpent}
                                      aria-label={`Pact Slot ${slotIdx}`}
                                      onChange={() =>
                                        updateSession((prev) =>
                                          togglePactSlot(prev, derived.maxHp, slotIdx, sc.pact!.slots)
                                        )
                                      }
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        {sc.slots.map((cnt, i) => {
                          if (cnt <= 0) return null;
                          const lvl = i + 1;
                          const spent = Math.min(cnt, session.spellSlotsSpent[String(lvl)] || 0);
                          return (
                            <div className="session-slot-row" key={lvl}>
                              <span>
                                {lvl}º Círculo ({cnt - spent}/{cnt})
                              </span>
                              <div className="session-checks">
                                {Array.from({ length: cnt }, (_, idx) => {
                                  const slotIdx = idx + 1;
                                  const isSpent = spent >= slotIdx;
                                  return (
                                    <label className="session-check-hit" key={slotIdx}>
                                      <input
                                        type="checkbox"
                                        checked={isSpent}
                                        aria-label={`Espaço de ${lvl}º círculo #${slotIdx}`}
                                        onChange={() =>
                                          updateSession((prev) =>
                                            toggleSpellSlot(prev, derived.maxHp, lvl, slotIdx, cnt)
                                          )
                                        }
                                      />
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {displayedSpells.length === 0 ? (
                  <div className="muted" style={{ fontSize: "12px" }}>
                    Nenhuma magia selecionada.
                  </div>
                ) : (
                  <>
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
                      const grp = displayedSpells.filter((s) => s.level === lvl);
                      if (!grp.length) return null;
                      return (
                        <div key={lvl} style={{ marginBottom: "6px", fontSize: "12px" }}>
                          <strong>{lvl === 0 ? "Truques" : `${lvl}º Círculo`}:</strong>{" "}
                          {grp
                            .map(
                              (s) =>
                                `${I.tSpell(s).name}${s.concentration ? " (C)" : ""}${
                                  s.ritual ? " (R)" : ""
                                }${bonusSpellSet.has(s.id) ? " (Bônus)" : ""}${
                                  raceSpellSet.has(s.id) ? " (Raça)" : ""
                                }`
                            )
                            .join(", ")}
                        </div>
                      );
                    })}

                    <div
                      style={{
                        marginTop: "10px",
                        borderTop: "1px solid var(--border-subtle)",
                        paddingTop: "8px",
                      }}
                    >
                      {displayedSpells
                        .slice()
                        .sort(
                          (a, b) =>
                            a.level - b.level ||
                            I.tSpell(a).name.localeCompare(I.tSpell(b).name)
                        )
                        .map((s) => {
                          const spOut = I.tSpell(s);
                          const lvlLbl = s.level === 0 ? "Truque" : `${s.level}º Círculo`;
                          const bonusTag = bonusSpellSet.has(s.id) ? " • Bônus" : "";
                          const raceTag = raceSpellSet.has(s.id) ? " • Raça" : "";
                          return (
                            <div className="trait-item" key={s.id}>
                              <h4>
                                {spOut.name}{" "}
                                <span className="muted">
                                  ({lvlLbl} • {spOut.school}
                                  {s.concentration ? " • C" : ""}
                                  {s.ritual ? " • R" : ""}
                                  {bonusTag}
                                  {raceTag})
                                </span>
                              </h4>
                              <div
                                className="muted"
                                style={{ fontSize: "11px", marginBottom: "3px" }}
                              >
                                {spOut.time} • {spOut.range} • {spOut.components || "-"} •{" "}
                                {spOut.duration}
                              </div>
                              <div className="trait-text">{spOut.description}</div>
                            </div>
                          );
                        })}
                    </div>
                  </>
                )}
              </div>
            )}

            {hasAnyNotes && (
              <div className="sheet-box">
                <div className="sheet-box-title">Personalidade &amp; Notas</div>
                <div style={{ fontSize: "12px", whiteSpace: "pre-line" }}>
                  {activeChar.notes.personality && (
                    <div>
                      <strong>Personalidade:</strong> {activeChar.notes.personality}
                    </div>
                  )}
                  {activeChar.notes.ideals && (
                    <div>
                      <strong>Ideais:</strong> {activeChar.notes.ideals}
                    </div>
                  )}
                  {activeChar.notes.bonds && (
                    <div>
                      <strong>Vínculos:</strong> {activeChar.notes.bonds}
                    </div>
                  )}
                  {activeChar.notes.flaws && (
                    <div>
                      <strong>Defeitos:</strong> {activeChar.notes.flaws}
                    </div>
                  )}
                  {activeChar.notes.appearance && (
                    <div>
                      <strong>Aparência:</strong> {activeChar.notes.appearance}
                    </div>
                  )}
                  {activeChar.notes.backstory && (
                    <div style={{ marginTop: "6px" }}>
                      <strong>História:</strong> {activeChar.notes.backstory}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
