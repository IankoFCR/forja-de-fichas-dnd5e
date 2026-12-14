import { Fragment } from "react";
import { useApp } from "../../context/AppContext";
import { parseNumericOverride } from "../../domain/markdown";
import * as R from "../../domain/rules";
import { formatClassesLabel } from "../../domain/wizardHelpers";
import * as I from "../../i18n";

export function FinalSheet() {
  const { activeChar, derived, updateActiveChar, exportActiveMd, requestPrint } = useApp();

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
  const raceDisplay = derived.race ? I.tRaceName(derived.race) : "-";
  const raceBaseDisplay = derived.race ? I.tRaceBaseName(derived.race) : "";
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
                return (
                  <div className="sheet-ab-box" key={k}>
                    <div className="lbl">{R.ABILITY_LABELS[k].pt}</div>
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
                return (
                  <div className="sheet-line-row" key={k}>
                    <span>
                      <span
                        className={`prof-dot${sv.proficient ? " filled" : ""}`}
                        aria-hidden="true"
                      />
                      <span className="visually-hidden">
                        {sv.proficient ? "Proficiente" : "Não proficiente"} —{" "}
                      </span>
                      {R.ABILITY_LABELS[k].pt} ({R.ABILITY_LABELS[k].short})
                    </span>
                    <strong>{R.formatMod(sv.bonus)}</strong>
                  </div>
                );
              })}
            </div>

            <div className="sheet-box">
              <div className="sheet-box-title">Perícias (Skills)</div>
              {derived.skills.list.map((sk) => (
                <div className="sheet-line-row" key={sk.key}>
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
              <div className="combat-pill">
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
                <div className="table-scroll">
                  <table className="list-table">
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
                        return (
                          <tr key={w.uid || w.id}>
                            <td>
                              <strong>{I.tItem(w).name}</strong>
                              {!w.equipped && <span className="muted"> (guardada)</span>}
                            </td>
                            <td>
                              <strong>{R.formatMod(w.attack.hitBonus)}</strong>
                            </td>
                            <td>{w.attack.dmgStr}</td>
                            <td>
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
                    .map(
                      (e) =>
                        `${e.qty > 1 ? `${e.qty}x ` : ""}${I.tItem(e).name}${
                          e.equipped ? " (Eq)" : ""
                        }${e.attunement && e.attuned ? " (Sint)" : ""}`
                    )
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
              {derived.race?.traits
                ?.filter((t) => !["Age", "Alignment", "Size", "Language"].includes(t.name))
                .map((t, idx) => {
                  const trOut = I.tRaceTrait(t);
                  return (
                    <div className="trait-item" key={`rt-${t.name}-${idx}`}>
                      <h4>
                        {trOut.name} <span className="muted">({raceBaseDisplay})</span>
                      </h4>
                      <div className="trait-text">{trOut.text}</div>
                    </div>
                  );
                })}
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
                        borderTop: "1px solid var(--border-color)",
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
