import { useApp } from "../../context/AppContext";
import * as R from "../../domain/rules";
import { getDuplicateSet } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import { InlineWarning } from "../common/InlineWarning";

interface LanguageSelectProps {
  value: string;
  autoSet: Set<string>;
  dups: Set<string>;
  onChange: (val: string) => void;
  ariaLabel: string;
  dataAttr: Record<string, string | number>;
}

function LanguageSelect({
  value,
  autoSet,
  dups,
  onChange,
  ariaLabel,
  dataAttr,
}: LanguageSelectProps) {
  const isDup = Boolean(value && (dups.has(value) || autoSet.has(value.toLowerCase())));
  return (
    <select
      {...dataAttr}
      aria-label={ariaLabel}
      className={isDup ? "select-duplicate" : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">-- Escolher Idioma --</option>
      <optgroup label="Idiomas Comuns">
        {R.LANGUAGES.standard.map((l) => {
          const known = autoSet.has(l.toLowerCase());
          return (
            <option key={l} value={l}>
              {I.tLanguage(l)}
              {known ? " (já conhecido)" : ""}
            </option>
          );
        })}
      </optgroup>
      <optgroup label="Idiomas Exóticos">
        {R.LANGUAGES.exotic.map((l) => {
          const known = autoSet.has(l.toLowerCase());
          return (
            <option key={l} value={l}>
              {I.tLanguage(l)}
              {known ? " (já conhecido)" : ""}
            </option>
          );
        })}
      </optgroup>
    </select>
  );
}

interface ToolSelectProps {
  value: string;
  category: "any" | "artisan" | "instrument" | "gaming";
  autoSet: Set<string>;
  dups: Set<string>;
  onChange: (val: string) => void;
  ariaLabel: string;
  dataAttr: Record<string, string | number>;
}

function ToolSelect({
  value,
  category,
  autoSet,
  dups,
  onChange,
  ariaLabel,
  dataAttr,
}: ToolSelectProps) {
  const isDup = Boolean(value && (dups.has(value) || autoSet.has(value.toLowerCase())));
  const groups =
    category === "artisan"
      ? [{ label: "Ferramentas de Artesão", items: R.TOOLS.artisan }]
      : category === "instrument"
        ? [{ label: "Instrumentos Musicais", items: R.TOOLS.instrument }]
        : category === "gaming"
          ? [{ label: "Jogos (Gaming Sets)", items: R.TOOLS.gaming }]
          : [
              { label: "Ferramentas de Artesão", items: R.TOOLS.artisan },
              { label: "Instrumentos Musicais", items: R.TOOLS.instrument },
              { label: "Jogos (Gaming Sets)", items: R.TOOLS.gaming },
              { label: "Kits & Veículos", items: R.TOOLS.other },
            ];

  return (
    <select
      {...dataAttr}
      aria-label={ariaLabel}
      className={isDup ? "select-duplicate" : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">-- Escolher Ferramenta --</option>
      {groups.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.items.map((t) => {
            const known = autoSet.has(t.toLowerCase());
            return (
              <option key={t} value={t}>
                {t}
                {known ? " (já possui)" : ""}
              </option>
            );
          })}
        </optgroup>
      ))}
    </select>
  );
}

export function Step6Proficiencies() {
  const { activeChar, derived, updateActiveChar } = useApp();
  const cls = derived.cls;
  const { canExpertise, maxExpertise, sources: expertiseSources } = R.getExpertiseConfig(
    derived.classes || []
  );

  // Languages
  const autoLangs = [
    ...new Set([
      ...(derived.race?.languages?.fixed || []),
      ...(derived.bg?.languagesFixed || []),
    ]),
  ];
  const autoLangSet = new Set(autoLangs.map((l) => l.toLowerCase()));
  const langSlotCount = R.getGrantedLanguageSlotCount(derived.race, derived.bg);
  const grantedLangPicks = Array.from(
    { length: langSlotCount },
    (_, i) => activeChar.languages?.[i] || ""
  );
  const extraLangPicks = activeChar.extraLanguages || [];
  const allLangChoices = [...grantedLangPicks, ...extraLangPicks];
  const langDups = getDuplicateSet(allLangChoices.filter(Boolean));
  const langAutoOverlap = allLangChoices.some((l) => l && autoLangSet.has(l.toLowerCase()));

  // Tools
  const toolClassSource = derived.classes?.length ? derived.classes : cls;
  const raceTool = R.getResolvedRaceTool(activeChar, derived.race);
  const fixedTools = [
    ...new Set([
      ...(raceTool ? [raceTool] : []),
      ...R.getFixedTools(toolClassSource, derived.bg),
    ]),
  ];
  const fixedToolSet = new Set(fixedTools.map((t) => t.toLowerCase()));
  const toolSlots = R.getGrantedToolChoices(toolClassSource, derived.bg);
  const grantedToolPicks = toolSlots.map((_, i) => activeChar.toolProficiencies?.[i] || "");
  const extraToolPicks = activeChar.extraTools || [];
  const allToolChoices = [...grantedToolPicks, ...extraToolPicks];
  const toolDups = getDuplicateSet(allToolChoices.filter(Boolean));
  const toolAutoOverlap = allToolChoices.some((t) => t && fixedToolSet.has(t.toLowerCase()));

  // Weapon Masteries
  const masteryInfo = derived.weaponMastery || { maxCount: 0, ruleLabel: "", weapons: [] };
  const eligibleMasteryWeapons =
    masteryInfo.maxCount > 0
      ? R.getEligibleMasteryWeapons(activeChar, cls, derived.subclass, derived.abilities)
      : [];
  const masterySlots = Array.from(
    { length: masteryInfo.maxCount },
    (_, i) => activeChar.weaponMasteries?.[i] || ""
  );
  const masteryDups = getDuplicateSet(
    masterySlots.filter(Boolean).map((m) => m.toLowerCase())
  );

  return (
    <>
      <div className="panel">
        <div className="panel-title">
          <span>Resumo das Perícias</span>
          {canExpertise ? (
            <span className="badge badge-gold">
              Especialização (2x): {(activeChar.skillExpertise || []).length} / {maxExpertise}
            </span>
          ) : (
            <span className="badge">Perícias escolhidas na Etapa 3 (Classe)</span>
          )}
        </div>
        <p className="text-secondary" style={{ fontSize: "12.5px", marginBottom: "12px" }}>
          Aqui você visualiza os bônus finais de todas as 18 perícias (Raça + Antecedente +
          Classe).
          {canExpertise && expertiseSources.length > 0 && (
            <>
              {" "}
              Por {expertiseSources.join(" + ")}, marque até {maxExpertise} perícias proficientes
              com <strong>Especialização (2x)</strong>.
            </>
          )}
        </p>

        <div className="skills-grid">
          {derived.skills.list.map((sk) => (
            <div key={sk.key} className={`skill-row${sk.proficient ? " proficient" : ""}`}>
              <div className="skill-left">
                <span
                  className={`prof-dot${sk.expertise ? " double" : sk.proficient ? " filled" : ""}`}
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
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 500 }}>
                    {sk.pt} <span className="muted">({sk.en})</span>
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    {R.ABILITY_LABELS[sk.ability].short}
                    {sk.sources.length
                      ? ` • ${sk.sources.join(", ")}`
                      : sk.jackOfAllTrades
                        ? " • Jack of All Trades (+1/2 prof)"
                        : ""}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {sk.proficient && canExpertise && (
                  <label
                    title="Especialização (2x bônus de proficiência)"
                    style={{
                      fontSize: "11px",
                      display: "flex",
                      alignItems: "center",
                      gap: "3px",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      data-skill-exp={sk.key}
                      aria-label={`Especialização em ${sk.pt}`}
                      checked={sk.expertise}
                      disabled={
                        !sk.expertise && (activeChar.skillExpertise || []).length >= maxExpertise
                      }
                      style={{ width: "auto" }}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        updateActiveChar((prev) => {
                          let list = [...(prev.skillExpertise || [])];
                          if (checked) {
                            if (!list.includes(sk.key)) list.push(sk.key);
                          } else {
                            list = list.filter((s) => s !== sk.key);
                          }
                          return { ...prev, skillExpertise: list };
                        });
                      }}
                    />
                    2x
                  </label>
                )}
                <div className="skill-bonus">{R.formatMod(sk.bonus)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Languages */}
      <div className="panel">
        <div className="panel-title">
          <span>Idiomas</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            id="btn-add-extra-lang"
            onClick={() =>
              updateActiveChar((prev) => ({
                ...prev,
                extraLanguages: [...(prev.extraLanguages || []), ""],
              }))
            }
          >
            + Idioma Extra
          </button>
        </div>

        <div style={{ marginBottom: "10px" }}>
          <div className="field-label">Idiomas Automáticos (Raça / Antecedente)</div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {(autoLangs.length ? autoLangs : ["Common"]).map((l) => (
              <span key={l} className="badge badge-green">
                {I.tLanguage(l)}
              </span>
            ))}
          </div>
        </div>

        {langSlotCount > 0 ? (
          <>
            <div className="field-label" style={{ marginTop: "10px" }}>
              Idiomas Concedidos para Escolher ({langSlotCount})
            </div>
            <div className="form-grid" style={{ marginBottom: "10px" }}>
              {grantedLangPicks.map((val, idx) => (
                <div key={idx}>
                  <LanguageSelect
                    value={val}
                    autoSet={autoLangSet}
                    dups={langDups}
                    ariaLabel={`Idioma concedido #${idx + 1}`}
                    dataAttr={{ "data-lang-slot": idx }}
                    onChange={(nextVal) =>
                      updateActiveChar((prev) => {
                        const next = [...(prev.languages || [])];
                        next[idx] = nextVal;
                        return { ...prev, languages: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="muted" style={{ fontSize: "12px" }}>
            Sua raça e antecedente não concedem idiomas extras à escolha.
          </p>
        )}

        {extraLangPicks.length > 0 && (
          <>
            <div className="field-label" style={{ marginTop: "10px" }}>
              Idiomas Adicionais
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {extraLangPicks.map((val, idx) => (
                <div key={idx} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <LanguageSelect
                    value={val}
                    autoSet={autoLangSet}
                    dups={langDups}
                    ariaLabel={`Idioma adicional #${idx + 1}`}
                    dataAttr={{ "data-extra-lang": idx }}
                    onChange={(nextVal) =>
                      updateActiveChar((prev) => {
                        const next = [...(prev.extraLanguages || [])];
                        next[idx] = nextVal;
                        return { ...prev, extraLanguages: next };
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    data-del-extra-lang={idx}
                    aria-label={`Remover idioma adicional #${idx + 1}`}
                    onClick={() =>
                      updateActiveChar((prev) => ({
                        ...prev,
                        extraLanguages: (prev.extraLanguages || []).filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {langDups.size > 0 && (
          <InlineWarning message="Você selecionou o mesmo idioma mais de uma vez. Idiomas não podem ser repetidos." />
        )}
        {langAutoOverlap && (
          <InlineWarning
            amber
            message="Você selecionou um idioma que já conhece automaticamente pela Raça ou Antecedente."
          />
        )}
      </div>

      {/* Tools */}
      <div className="panel">
        <div className="panel-title">
          <span>Ferramentas (Tools &amp; Kits)</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            id="btn-add-extra-tool"
            onClick={() =>
              updateActiveChar((prev) => ({
                ...prev,
                extraTools: [...(prev.extraTools || []), ""],
              }))
            }
          >
            + Ferramenta Extra
          </button>
        </div>

        <div style={{ marginBottom: "10px" }}>
          <div className="field-label">Ferramentas Automáticas (Raça / Classe / Antecedente)</div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {fixedTools.length > 0 ? (
              fixedTools.map((t) => (
                <span key={t} className="badge badge-green">
                  {t}
                </span>
              ))
            ) : (
              <span className="muted" style={{ fontSize: "12px" }}>
                Nenhuma fixa
              </span>
            )}
          </div>
        </div>

        {toolSlots.length > 0 && (
          <>
            <div className="field-label" style={{ marginTop: "10px" }}>
              Escolhas de Ferramenta Concedidas ({toolSlots.length})
            </div>
            <div className="form-grid" style={{ marginBottom: "10px" }}>
              {toolSlots.map((slot, idx) => (
                <div key={idx}>
                  <div
                    style={{
                      fontSize: "11.5px",
                      color: "var(--text-secondary)",
                      marginBottom: "4px",
                    }}
                  >
                    {slot.label}
                  </div>
                  <ToolSelect
                    value={grantedToolPicks[idx]}
                    category={slot.category}
                    autoSet={fixedToolSet}
                    dups={toolDups}
                    ariaLabel={slot.label}
                    dataAttr={{ "data-tool-slot": idx }}
                    onChange={(nextVal) =>
                      updateActiveChar((prev) => {
                        const next = [...(prev.toolProficiencies || [])];
                        next[idx] = nextVal;
                        return { ...prev, toolProficiencies: next };
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {extraToolPicks.length > 0 && (
          <>
            <div className="field-label" style={{ marginTop: "10px" }}>
              Ferramentas Adicionais
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {extraToolPicks.map((val, idx) => (
                <div key={idx} style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <ToolSelect
                    value={val}
                    category="any"
                    autoSet={fixedToolSet}
                    dups={toolDups}
                    ariaLabel={`Ferramenta adicional #${idx + 1}`}
                    dataAttr={{ "data-extra-tool": idx }}
                    onChange={(nextVal) =>
                      updateActiveChar((prev) => {
                        const next = [...(prev.extraTools || [])];
                        next[idx] = nextVal;
                        return { ...prev, extraTools: next };
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    data-del-extra-tool={idx}
                    aria-label={`Remover ferramenta adicional #${idx + 1}`}
                    onClick={() =>
                      updateActiveChar((prev) => ({
                        ...prev,
                        extraTools: (prev.extraTools || []).filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {toolDups.size > 0 && (
          <InlineWarning message="Você selecionou a mesma ferramenta mais de uma vez. Escolha ferramentas diferentes." />
        )}
        {toolAutoOverlap && (
          <InlineWarning
            amber
            message="Você selecionou uma ferramenta que já possui automaticamente pela Classe ou Antecedente."
          />
        )}
      </div>

      {/* Weapon Masteries */}
      {(masteryInfo.maxCount > 0 || masteryInfo.ruleLabel) && (
        <div className="panel">
          <div className="panel-title">
            <span>Maestria de Armas</span>
            {masteryInfo.maxCount > 0 ? (
              <span className="badge badge-gold">
                {masteryInfo.weapons.length} / {masteryInfo.maxCount}
              </span>
            ) : (
              <span className="badge">Bloqueado</span>
            )}
          </div>
          <p className="text-secondary" style={{ fontSize: "12.5px", marginBottom: "10px" }}>
            {masteryInfo.ruleLabel}. Sempre que terminar um <strong>Descanso Longo</strong>, você
            pode trocar suas escolhas de maestria.
          </p>

          {masteryInfo.maxCount > 0 && (
            <>
              <div className="form-grid" style={{ marginBottom: "10px" }}>
                {masterySlots.map((val, idx) => {
                  const isDup = Boolean(val && masteryDups.has(val.toLowerCase()));
                  return (
                    <div key={idx}>
                      <div
                        style={{
                          fontSize: "11.5px",
                          color: "var(--text-secondary)",
                          marginBottom: "4px",
                        }}
                      >
                        Arma com Maestria #{idx + 1}
                      </div>
                      <select
                        data-mastery-slot={idx}
                        aria-label={`Arma com maestria #${idx + 1}`}
                        style={isDup ? { borderColor: "var(--accent-crimson)" } : undefined}
                        value={val}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          updateActiveChar((prev) => {
                            const next = Array.isArray(prev.weaponMasteries)
                              ? [...prev.weaponMasteries]
                              : [];
                            next[idx] = nextVal;
                            return { ...prev, weaponMasteries: next };
                          });
                        }}
                      >
                        <option value="">-- Selecionar arma --</option>
                        {eligibleMasteryWeapons.map((w) => {
                          const isCorp = (w.properties || []).some(
                            (p) => p.toLowerCase() === "corporal"
                          );
                          const tag = isCorp
                            ? " [Corporal]"
                            : w.source === "Xyleff"
                              ? " [HB]"
                              : "";
                          return (
                            <option key={w.id} value={w.id}>
                              {w.name} ({w.mastery}){tag}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  );
                })}
              </div>

              {masteryDups.size > 0 && (
                <InlineWarning message="Você selecionou a mesma arma mais de uma vez. Escolha tipos de armas diferentes." />
              )}

              {masteryInfo.weapons.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    marginTop: "8px",
                  }}
                >
                  {masteryInfo.weapons.map((w) => (
                    <div
                      key={w.id}
                      style={{
                        fontSize: "12px",
                        padding: "6px 10px",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "6px",
                        background: "var(--bg-elevated)",
                      }}
                    >
                      <strong>{w.name}</strong> —{" "}
                      <span className="badge badge-gold" style={{ fontSize: "10.5px" }}>
                        {w.mastery}
                      </span>
                      <div className="text-secondary" style={{ marginTop: "3px" }}>
                        {w.mastery ? R.WEAPON_MASTERY_DESCRIPTIONS[w.mastery] || "" : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
