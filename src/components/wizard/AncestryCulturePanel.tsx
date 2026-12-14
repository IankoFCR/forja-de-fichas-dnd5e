import { useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";
import {
  buildDefaultSelectedAncestryTraits,
  buildDefaultSelectedCultureTraits,
  getRaceAncestryTraitEntries,
  getRaceCultureTraitEntries,
} from "../../domain/ancestryCulture";
import * as R from "../../domain/rules";
import { createDefaultAncestryCultureConfig } from "../../domain/state";
import {
  formatRaceBonusesText,
  getSubraceLabel,
  groupRacesByBase,
  normSearch,
} from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type {
  AncestryCultureAbilitySource,
  AncestryCultureConfig,
  AncestryCultureTraitEntry,
  Race,
} from "../../types/dnd";
import { BookBadge } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";
import { RaceChoicesSection } from "./RaceChoicesSection";

interface RaceGroupedSelectProps {
  id: string;
  ariaLabel: string;
  dataAttr: Record<string, string>;
  value: string;
  groups: ReturnType<typeof groupRacesByBase>;
  onChange: (raceId: string) => void;
  placeholder: string;
}

function RaceGroupedSelect({
  id,
  ariaLabel,
  dataAttr,
  value,
  groups,
  onChange,
  placeholder,
}: RaceGroupedSelectProps) {
  return (
    <select
      id={id}
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...dataAttr}
    >
      <option value="">{placeholder}</option>
      {groups.map((g) => (
        <optgroup key={g.key} label={g.displayName}>
          {g.variants.map((v) => {
            const subLbl = getSubraceLabel(v, g.key);
            const fullLbl =
              g.variants.length === 1 && subLbl === "Padrão"
                ? `${g.displayName} (${v.source})`
                : `${g.displayName} — ${subLbl} (${v.source})`;
            return (
              <option key={v.id} value={v.id}>
                {fullLbl}
              </option>
            );
          })}
        </optgroup>
      ))}
    </select>
  );
}

function TraitToggleList({
  entries,
  selectedKeys,
  maxReached,
  onToggle,
}: {
  entries: AncestryCultureTraitEntry[];
  selectedKeys: Set<string>;
  maxReached: boolean;
  onToggle: (key: string, checked: boolean) => void;
}) {
  if (entries.length === 0) {
    return (
      <p className="muted" style={{ fontSize: "12px", margin: "4px 0 0" }}>
        Nenhum traço específico nesta categoria (mantém tamanho, deslocamento ou idiomas).
      </p>
    );
  }

  return (
    <div className="ac-trait-list">
      {entries.map((entry) => {
        const checked = selectedKeys.has(entry.key) || selectedKeys.has(entry.trait.name);
        const disabled = !checked && maxReached;
        const trOut = I.tRaceTrait(entry.trait);
        return (
          <label
            key={entry.key}
            className={`ac-trait-option${checked ? " checked" : ""}${disabled ? " disabled" : ""}`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              data-ac-trait-key={entry.key}
              onChange={(e) => onToggle(entry.key, e.target.checked)}
            />
            <div className="ac-trait-body">
              <div className="ac-trait-header">
                <strong>{trOut.name}</strong>
                <div className="ac-trait-tags">
                  {entry.grantsDarkvision && (
                    <span className="badge badge-blue">
                      VE {I.tSpeedNum(entry.grantsDarkvision)}
                    </span>
                  )}
                  {entry.grantsResistances && entry.grantsResistances.length > 0 && (
                    <span className="badge badge-gold">
                      Resist.: {entry.grantsResistances.map((r) => I.tResistance(r)).join(", ")}
                    </span>
                  )}
                </div>
              </div>
              <div className="ac-trait-desc">{trOut.text}</div>
            </div>
          </label>
        );
      })}
    </div>
  );
}

/** Optional Ancestry & Culture / Mixed-Heritage builder inside Step 2. */
export function AncestryCulturePanel({ allRaces }: { allRaces: Race[] }) {
  const { activeChar, derived, updateActiveChar } = useApp();
  const [originFilterInput, setOriginFilterInput] = useState("");

  const cfg: AncestryCultureConfig =
    activeChar.ancestryCulture || createDefaultAncestryCultureConfig({ enabled: true });

  const filterNorm = normSearch(originFilterInput).trim();
  const filteredRaces = useMemo(() => {
    if (!filterNorm) return allRaces;
    return allRaces.filter(
      (r) =>
        normSearch(r.name).includes(filterNorm) ||
        normSearch(I.tRaceName(r)).includes(filterNorm) ||
        normSearch(I.tRaceBaseName(r)).includes(filterNorm)
    );
  }, [allRaces, filterNorm]);

  const groups = useMemo(() => groupRacesByBase(filteredRaces), [filteredRaces]);

  const primaryRace = R.getRaceById(cfg.primaryAncestryId);
  const secondaryRace = cfg.isMixed ? R.getRaceById(cfg.secondaryAncestryId) : null;
  const cultureRace = R.getRaceById(cfg.cultureRaceId);

  const primaryEntries = useMemo(
    () => getRaceAncestryTraitEntries(primaryRace, "primary"),
    [primaryRace]
  );
  const secondaryEntries = useMemo(
    () => (cfg.isMixed ? getRaceAncestryTraitEntries(secondaryRace, "secondary") : []),
    [cfg.isMixed, secondaryRace]
  );
  const cultureEntries = useMemo(
    () => getRaceCultureTraitEntries(cultureRace),
    [cultureRace]
  );

  const selectedAncestrySet = new Set(cfg.selectedAncestryTraits || []);
  const selectedCultureSet = new Set(cfg.selectedCultureTraits || []);

  const maxAllowed = cfg.isMixed
    ? Math.max(primaryEntries.length, secondaryEntries.length)
    : primaryEntries.length;
  const activeAncestrySelectedCount = [
    ...primaryEntries,
    ...secondaryEntries,
  ].filter((e) => selectedAncestrySet.has(e.key) || selectedAncestrySet.has(e.trait.name)).length;
  const ancestryCapReached = Boolean(
    cfg.isMixed && maxAllowed > 0 && activeAncestrySelectedCount >= maxAllowed
  );

  const updateConfig = (
    updater: (prevCfg: AncestryCultureConfig) => AncestryCultureConfig,
    resetFields: Partial<{
      raceChoiceBonuses: boolean;
      raceSkillChoices: boolean;
      raceFeatChoice: boolean;
      raceSizeChoice: boolean;
      raceCantripChoice: boolean;
      raceToolChoice: boolean;
    }> = {}
  ) => {
    updateActiveChar((prev) => {
      const current = prev.ancestryCulture || createDefaultAncestryCultureConfig({ enabled: true });
      const nextCfg = updater(current);
      return {
        ...prev,
        ancestryCulture: nextCfg,
        ...(resetFields.raceChoiceBonuses ? { raceChoiceBonuses: [] } : {}),
        ...(resetFields.raceSkillChoices ? { raceSkillChoices: [] } : {}),
        ...(resetFields.raceFeatChoice ? { raceFeatChoice: null } : {}),
        ...(resetFields.raceSizeChoice ? { raceSizeChoice: "" } : {}),
        ...(resetFields.raceCantripChoice ? { raceCantripChoice: "" } : {}),
        ...(resetFields.raceToolChoice ? { raceToolChoice: "" } : {}),
      };
    });
  };

  const handleToggleMixed = (isMixed: boolean) => {
    updateConfig(
      (prevCfg) => {
        const prim = R.getRaceById(prevCfg.primaryAncestryId);
        const sec = isMixed ? R.getRaceById(prevCfg.secondaryAncestryId) : null;
        return {
          ...prevCfg,
          isMixed,
          abilitySource:
            !isMixed && prevCfg.abilitySource === "secondary"
              ? "flexible"
              : prevCfg.abilitySource || "flexible",
          selectedAncestryTraits: buildDefaultSelectedAncestryTraits(prim, sec, isMixed),
        };
      },
      { raceSizeChoice: true }
    );
  };

  const handleChangePrimary = (raceId: string) => {
    const newPrim = R.getRaceById(raceId);
    updateConfig(
      (prevCfg) => {
        const sec = prevCfg.isMixed ? R.getRaceById(prevCfg.secondaryAncestryId) : null;
        return {
          ...prevCfg,
          primaryAncestryId: raceId,
          selectedAncestryTraits: buildDefaultSelectedAncestryTraits(
            newPrim,
            sec,
            prevCfg.isMixed
          ),
        };
      },
      { raceChoiceBonuses: cfg.abilitySource === "primary", raceSizeChoice: true }
    );
  };

  const handleChangeSecondary = (raceId: string) => {
    const newSec = R.getRaceById(raceId);
    updateConfig(
      (prevCfg) => {
        const prim = R.getRaceById(prevCfg.primaryAncestryId);
        return {
          ...prevCfg,
          secondaryAncestryId: raceId,
          selectedAncestryTraits: buildDefaultSelectedAncestryTraits(
            prim,
            newSec,
            prevCfg.isMixed
          ),
        };
      },
      { raceChoiceBonuses: cfg.abilitySource === "secondary", raceSizeChoice: true }
    );
  };

  const handleChangeCulture = (raceId: string) => {
    const newCult = R.getRaceById(raceId);
    updateConfig(
      (prevCfg) => ({
        ...prevCfg,
        cultureRaceId: raceId,
        selectedCultureTraits: buildDefaultSelectedCultureTraits(newCult),
      }),
      {
        raceChoiceBonuses: cfg.abilitySource === "culture",
        raceSkillChoices: true,
        raceFeatChoice: true,
        raceCantripChoice: true,
        raceToolChoice: true,
      }
    );
  };

  const handleToggleAncestryTrait = (key: string, checked: boolean) => {
    updateConfig((prevCfg) => {
      const current = new Set(prevCfg.selectedAncestryTraits || []);
      if (checked) {
        if (prevCfg.isMixed && maxAllowed > 0 && activeAncestrySelectedCount >= maxAllowed) {
          return prevCfg;
        }
        current.add(key);
      } else {
        current.delete(key);
        const sepIdx = key.indexOf("::");
        if (sepIdx !== -1) current.delete(key.slice(sepIdx + 2));
      }
      return {
        ...prevCfg,
        selectedAncestryTraits: [...current],
      };
    });
  };

  const handleToggleCultureTrait = (key: string, checked: boolean) => {
    updateConfig((prevCfg) => {
      const current = new Set(prevCfg.selectedCultureTraits || []);
      if (checked) {
        current.add(key);
      } else {
        current.delete(key);
        const sepIdx = key.indexOf("::");
        if (sepIdx !== -1) current.delete(key.slice(sepIdx + 2));
      }
      return {
        ...prevCfg,
        selectedCultureTraits: [...current],
      };
    });
  };

  const acInfo = derived.ancestryCulture;
  const composedRace = derived.race;

  return (
    <div className="split-view" data-ancestry-culture-panel="true">
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {/* Identidade & Filtro */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-title">
            <span>Linhagem &amp; Nome na Ficha</span>
            <span className="badge badge-blue">Ancestry &amp; Culture</span>
          </div>

          <div className="grid-2-sm" style={{ marginBottom: "10px" }}>
            <div>
              <label className="field-label" htmlFor="ac-custom-label">
                Nome personalizado da linhagem (opcional)
              </label>
              <input
                type="text"
                id="ac-custom-label"
                data-ac-custom-label="true"
                placeholder={acInfo?.autoLabel || "Ex: Meio-Elfo das Montanhas"}
                value={cfg.customLabel || ""}
                onChange={(e) =>
                  updateConfig((prevCfg) => ({ ...prevCfg, customLabel: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="field-label" htmlFor="ac-origin-search">
                Filtrar origens nos seletores ({filteredRaces.length} versões)
              </label>
              <input
                type="search"
                id="ac-origin-search"
                placeholder="Buscar raça/sub-raça..."
                value={originFilterInput}
                onChange={(e) => setOriginFilterInput(e.target.value)}
              />
            </div>
          </div>

          {acInfo?.autoLabel && (
            <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
              <strong>Rótulo automático:</strong> {acInfo.autoLabel}
            </div>
          )}
        </div>

        {/* Ancestralidade Biológica */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-title">
            <span>1. Ancestralidade (Traços Biológicos)</span>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                id="ac-mixed-toggle"
                data-ac-mixed-toggle="true"
                checked={cfg.isMixed}
                style={{ width: "auto" }}
                onChange={(e) => handleToggleMixed(e.target.checked)}
              />
              <span>Mestiço (A + B)</span>
            </label>
          </div>

          <div className={cfg.isMixed ? "grid-2-sm" : undefined} style={{ marginBottom: "10px" }}>
            <div>
              <label className="field-label" htmlFor="ac-primary-select">
                {cfg.isMixed ? "Ancestralidade A (Principal)" : "Ancestralidade"}
              </label>
              <RaceGroupedSelect
                id="ac-primary-select"
                ariaLabel="Selecionar ancestralidade principal"
                dataAttr={{ "data-ac-primary-select": "true" }}
                value={cfg.primaryAncestryId}
                groups={groups}
                onChange={handleChangePrimary}
                placeholder="-- Escolher Ancestralidade A --"
              />
            </div>

            {cfg.isMixed && (
              <div>
                <label className="field-label" htmlFor="ac-secondary-select">
                  Ancestralidade B (Secundária)
                </label>
                <RaceGroupedSelect
                  id="ac-secondary-select"
                  ariaLabel="Selecionar ancestralidade secundária"
                  dataAttr={{ "data-ac-secondary-select": "true" }}
                  value={cfg.secondaryAncestryId}
                  groups={groups}
                  onChange={handleChangeSecondary}
                  placeholder="-- Escolher Ancestralidade B --"
                />
              </div>
            )}
          </div>

          {cfg.isMixed && primaryRace && secondaryRace && (
            <div className="grid-2-sm" style={{ marginBottom: "12px" }}>
              <div className="ac-origin-choice-box">
                <div className="field-label">Tamanho herdado de:</div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(["primary", "secondary"] as const).map((src) => {
                    const r = src === "primary" ? primaryRace : secondaryRace;
                    const active = (cfg.sizeFrom || "primary") === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                        data-ac-size-from={src}
                        onClick={() =>
                          updateConfig(
                            (prevCfg) => ({ ...prevCfg, sizeFrom: src }),
                            { raceSizeChoice: true }
                          )
                        }
                      >
                        {src === "primary" ? "A" : "B"}: {I.tSize(r.size)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ac-origin-choice-box">
                <div className="field-label">Deslocamento herdado de:</div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(["primary", "secondary"] as const).map((src) => {
                    const r = src === "primary" ? primaryRace : secondaryRace;
                    const active = (cfg.speedFrom || "primary") === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                        data-ac-speed-from={src}
                        onClick={() =>
                          updateConfig((prevCfg) => ({ ...prevCfg, speedFrom: src }))
                        }
                      >
                        {src === "primary" ? "A" : "B"}: {I.tSpeed(r.speedText)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {cfg.isMixed && (primaryRace || secondaryRace) && (
            <div style={{ marginBottom: "10px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginBottom: "6px",
                }}
              >
                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                  Selecione os traços biológicos herdados (máx. {maxAllowed}):
                </span>
                <span
                  data-ac-balance-badge="true"
                  className={`badge ${
                    acInfo?.balance.status === "warning" ? "badge-gold" : "badge-green"
                  }`}
                >
                  {activeAncestrySelectedCount} / {maxAllowed} selecionado(s) • sugerido: 2–4
                </span>
              </div>
              {acInfo && acInfo.balance.warnings.length > 0 && (
                <InlineWarning amber message={acInfo.balance.warnings.join(" ")} />
              )}
            </div>
          )}

          {primaryRace && (
            <div style={{ marginBottom: cfg.isMixed && secondaryRace ? "12px" : 0 }}>
              <div className="ac-subhead">
                <strong>
                  {cfg.isMixed ? `Origem A: ${I.tRaceName(primaryRace)}` : I.tRaceName(primaryRace)}
                </strong>
                <span className="muted" style={{ fontSize: "11.5px" }}>
                  {primaryEntries.length} traço(s) biológico(s)
                </span>
              </div>
              <TraitToggleList
                entries={primaryEntries}
                selectedKeys={selectedAncestrySet}
                maxReached={ancestryCapReached}
                onToggle={handleToggleAncestryTrait}
              />
            </div>
          )}

          {cfg.isMixed && secondaryRace && (
            <div>
              <div className="ac-subhead">
                <strong>Origem B: {I.tRaceName(secondaryRace)}</strong>
                <span className="muted" style={{ fontSize: "11.5px" }}>
                  {secondaryEntries.length} traço(s) biológico(s)
                </span>
              </div>
              <TraitToggleList
                entries={secondaryEntries}
                selectedKeys={selectedAncestrySet}
                maxReached={ancestryCapReached}
                onToggle={handleToggleAncestryTrait}
              />
            </div>
          )}
        </div>

        {/* Cultura Aprendida */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-title">
            <span>2. Cultura (Idiomas, Proficiências &amp; Tradições)</span>
            {cultureRace && (
              <span className="badge badge-gold">{cultureEntries.length} traço(s)</span>
            )}
          </div>

          <div style={{ marginBottom: "10px" }}>
            <label className="field-label" htmlFor="ac-culture-select">
              Cultura de Criação
            </label>
            <RaceGroupedSelect
              id="ac-culture-select"
              ariaLabel="Selecionar cultura"
              dataAttr={{ "data-ac-culture-select": "true" }}
              value={cfg.cultureRaceId}
              groups={groups}
              onChange={handleChangeCulture}
              placeholder="-- Escolher Cultura --"
            />
          </div>

          {cultureRace && (
            <>
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  flexWrap: "wrap",
                  marginBottom: "10px",
                  fontSize: "12px",
                }}
              >
                <span className="badge">
                  Idiomas:{" "}
                  {[
                    ...(cultureRace.languages?.fixed || []).map((l) => I.tLanguage(l)),
                    ...(cultureRace.languages?.choose
                      ? [`+${cultureRace.languages.choose} à escolha`]
                      : []),
                  ].join(", ") || "Comum"}
                </span>
                {composedRace && composedRace.armorProficiencies && composedRace.armorProficiencies.length > 0 && (
                  <span className="badge badge-blue">
                    Armaduras: {I.tProfList(composedRace.armorProficiencies).join(", ")}
                  </span>
                )}
                {composedRace && composedRace.weaponProficiencies && composedRace.weaponProficiencies.length > 0 && (
                  <span className="badge badge-blue">
                    Armas: {I.tProfList(composedRace.weaponProficiencies).join(", ")}
                  </span>
                )}
              </div>

              <TraitToggleList
                entries={cultureEntries}
                selectedKeys={selectedCultureSet}
                maxReached={false}
                onToggle={handleToggleCultureTrait}
              />
            </>
          )}
        </div>
      </div>

      {/* Inspector Consolidado da Linhagem */}
      <div>
        {!composedRace || !acInfo ? (
          <div className="detail-box">
            <p className="muted">
              Selecione ao menos uma <strong>Ancestralidade</strong> e uma{" "}
              <strong>Cultura</strong> ao lado para visualizar sua linhagem composta, atributos e
              traços finais.
            </p>
          </div>
        ) : (
          <div className="detail-box">
            <div className="card-top" style={{ marginBottom: "8px" }}>
              <h3>{acInfo.displayName}</h3>
              <BookBadge source={composedRace.source} extraClass="badge-gold" />
            </div>

            {acInfo.customLabel && acInfo.autoLabel && (
              <div className="muted" style={{ fontSize: "12px", marginBottom: "8px" }}>
                Origem: {acInfo.autoLabel}
              </div>
            )}

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px" }}>
              <span className="badge">Tamanho: {I.tSize([derived.size])}</span>
              <span className="badge">Desloc.: {I.tSpeed(composedRace.speedText)}</span>
              {composedRace.darkvision > 0 && (
                <span className="badge badge-blue">
                  Visão no Escuro {I.tSpeedNum(composedRace.darkvision)}
                </span>
              )}
              {composedRace.resist?.length > 0 && (
                <span className="badge badge-gold">
                  Resist.: {composedRace.resist.map((r) => I.tResistance(r)).join(", ")}
                </span>
              )}
            </div>

            {/* Origem dos Bônus de Atributos */}
            <div
              style={{
                background: "var(--bg-input)",
                padding: "10px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
                marginBottom: "10px",
              }}
            >
              <label className="field-label" htmlFor="ac-ability-source">
                Bônus de Atributos
              </label>
              <select
                id="ac-ability-source"
                data-ac-ability-source="true"
                aria-label="Origem dos bônus de atributos"
                value={acInfo.abilitySource}
                onChange={(e) => {
                  const val = e.target.value as AncestryCultureAbilitySource;
                  updateConfig(
                    (prevCfg) => ({ ...prevCfg, abilitySource: val }),
                    { raceChoiceBonuses: true }
                  );
                }}
              >
                <option value="flexible">Padrão Flexível (+2/+1 ou +1/+1/+1 à escolha)</option>
                {primaryRace && (
                  <option value="primary">
                    Herdar de {cfg.isMixed ? "Ancestralidade A" : "Ancestralidade"} (
                    {formatRaceBonusesText(primaryRace)})
                  </option>
                )}
                {cfg.isMixed && secondaryRace && (
                  <option value="secondary">
                    Herdar de Ancestralidade B ({formatRaceBonusesText(secondaryRace)})
                  </option>
                )}
                {cultureRace && (
                  <option value="culture">
                    Herdar da Cultura ({formatRaceBonusesText(cultureRace)})
                  </option>
                )}
              </select>
            </div>

            <RaceChoicesSection selectedRace={composedRace} />

            {acInfo.ancestryTraits.length > 0 && (
              <div style={{ marginTop: "12px" }}>
                <div className="field-label" style={{ color: "var(--accent-gold)" }}>
                  Ancestralidade (Traços Biológicos)
                </div>
                {acInfo.ancestryTraits.map((entry) => {
                  const trOut = I.tRaceTrait(entry.trait);
                  return (
                    <div className="trait-item" key={entry.key}>
                      <h4>
                        {trOut.name} <span className="muted">({entry.originLabel})</span>
                      </h4>
                      <div className="trait-text">{trOut.text}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {acInfo.cultureTraits.length > 0 && (
              <div style={{ marginTop: "12px" }}>
                <div className="field-label" style={{ color: "var(--accent-blue)" }}>
                  Cultura (Traços Aprendidos)
                </div>
                {acInfo.cultureTraits.map((entry) => {
                  const trOut = I.tRaceTrait(entry.trait);
                  return (
                    <div className="trait-item" key={entry.key}>
                      <h4>
                        {trOut.name} <span className="muted">({entry.originLabel})</span>
                      </h4>
                      <div className="trait-text">{trOut.text}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
