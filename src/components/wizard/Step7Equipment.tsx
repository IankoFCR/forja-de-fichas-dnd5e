import { Fragment, useEffect, useMemo, useState } from "react";
import { useApp } from "../../context/AppContext";
import { isItemsLoaded } from "../../data/catalog";
import * as R from "../../domain/rules";
import { normSearch } from "../../domain/wizardHelpers";
import * as I from "../../i18n";
import type { Currency, EquipmentItem, MaterialCategory, SpecialMaterial } from "../../types/dnd";
import { BookTag } from "../common/BookBadge";
import { InlineWarning } from "../common/InlineWarning";

interface CustomItemDraft {
  name: string;
  category: string;
  weight: string;
  rarity: string;
  attunement: boolean;
  description: string;
  weaponCategory: "simple" | "martial";
  weaponRange: "melee" | "ranged";
  dmg1: string;
  dmg2: string;
  dmgType: string;
  properties: string[];
  armorType: "LA" | "MA" | "HA" | "S";
  ac: string;
  bonusMagic: string;
}

const DEFAULT_CUSTOM_DRAFT: CustomItemDraft = {
  name: "",
  category: "gear",
  weight: "",
  rarity: "none",
  attunement: false,
  description: "",
  weaponCategory: "simple",
  weaponRange: "melee",
  dmg1: "1d6",
  dmg2: "",
  dmgType: "cortante",
  properties: [],
  armorType: "LA",
  ac: "11",
  bonusMagic: "0",
};

const CUSTOM_WEAPON_PROPS: Array<{ id: string; label: string }> = [
  { id: "Finesse", label: "Acuidade" },
  { id: "Light", label: "Leve" },
  { id: "Heavy", label: "Pesada" },
  { id: "Two-Handed", label: "Duas Mãos" },
  { id: "Versatile", label: "Versátil" },
  { id: "Thrown", label: "Arremesso" },
  { id: "Reach", label: "Alcance" },
  { id: "Ammunition", label: "Munição" },
];

const CUSTOM_RARITIES: Array<{ value: string; label: string }> = [
  { value: "none", label: "Comum / Padrão" },
  { value: "common", label: "Comum (Mágico)" },
  { value: "uncommon", label: "Incomum" },
  { value: "rare", label: "Raro" },
  { value: "very rare", label: "Muito Raro" },
  { value: "legendary", label: "Lendário" },
  { value: "artifact", label: "Artefato" },
];

const RARITY_KEY_MAP: Record<string, string> = {
  Comum: "common",
  Incomum: "uncommon",
  Raro: "rare",
  "Muito Raro": "very rare",
  "Lendário": "legendary",
};

const MATERIAL_CATEGORY_ORDER: MaterialCategory[] = ["metal", "vegetal", "geologico", "organico"];

interface MaterialSelectorProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  availableMaterials: SpecialMaterial[];
  item: Pick<EquipmentItem, "category" | "type" | "armorType">;
  baseCostCp?: number | null;
  sourceFilter?: "ALL" | string[];
}

function MaterialSelector({
  selectedIds,
  onChange,
  availableMaterials,
  item,
  baseCostCp,
  sourceFilter,
}: MaterialSelectorProps) {
  const selectedMats = useMemo(
    () =>
      selectedIds
        .map((id) => availableMaterials.find((m) => m.id === id))
        .filter((m): m is SpecialMaterial => Boolean(m)),
    [selectedIds, availableMaterials]
  );

  const grouped = useMemo(() => {
    const map: Record<MaterialCategory, SpecialMaterial[]> = {
      metal: [],
      vegetal: [],
      geologico: [],
      organico: [],
    };
    for (const m of availableMaterials) {
      if (map[m.category]) map[m.category].push(m);
    }
    return map;
  }, [availableMaterials]);

  const previewEffects = useMemo(
    () =>
      selectedIds.length > 0
        ? R.resolveItemMaterialEffects({ ...item, materialIds: selectedIds }, sourceFilter)
        : null,
    [item, selectedIds, sourceFilter]
  );

  const adjustedCostCp =
    baseCostCp !== undefined && baseCostCp !== null && selectedMats.length > 0
      ? R.getMaterialAdjustedCostCp(baseCostCp, selectedMats)
      : null;

  const canAddMore = selectedIds.length < R.MAX_ITEM_MATERIALS;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        padding: "8px 10px",
        background: "var(--bg-elevated)",
        borderRadius: "6px",
        border: "1px solid var(--border-subtle)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
        <span className="field-label" style={{ margin: 0 }}>
          Materiais (Xyleff) [{selectedIds.length}/{R.MAX_ITEM_MATERIALS}]:
        </span>
        {canAddMore && (
          <select
            className="field-input"
            aria-label="Adicionar material especial"
            style={{ maxWidth: "280px", padding: "4px 8px", fontSize: "12px" }}
            value=""
            onChange={(e) => {
              const id = e.target.value;
              if (!id || selectedIds.includes(id)) return;
              onChange([...selectedIds, id].slice(0, R.MAX_ITEM_MATERIALS));
            }}
          >
            <option value="">+ Adicionar material...</option>
            {MATERIAL_CATEGORY_ORDER.map((cat) =>
              grouped[cat].length > 0 ? (
                <optgroup key={cat} label={R.MATERIAL_CATEGORY_LABELS[cat]}>
                  {grouped[cat].map((m) => (
                    <option key={m.id} value={m.id} disabled={selectedIds.includes(m.id)}>
                      [{m.tier}] {m.name} ({R.formatMod(m.modifier)}, {m.costMultiplier}× PDE)
                    </option>
                  ))}
                </optgroup>
              ) : null
            )}
          </select>
        )}
        {selectedIds.length > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => onChange([])}
          >
            Limpar
          </button>
        )}
      </div>

      {selectedMats.length > 0 && (
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {selectedMats.map((m) => (
            <span
              key={m.id}
              className="badge badge-gold"
              style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px" }}
            >
              [{m.tier}] {m.name} ({R.formatMod(m.modifier)}, {m.costMultiplier}×)
              <button
                type="button"
                aria-label={`Remover ${m.name}`}
                style={{
                  background: "none",
                  border: "none",
                  color: "inherit",
                  cursor: "pointer",
                  padding: "0 2px",
                  fontWeight: 700,
                }}
                onClick={() => onChange(selectedIds.filter((id) => id !== m.id))}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {previewEffects && (
        <div className="muted" style={{ fontSize: "11px", lineHeight: 1.4 }}>
          <div>
            <strong>Modificador:</strong> {R.formatMod(previewEffects.modifier)} ·{" "}
            <strong>Dureza:</strong> {previewEffects.hardness} ·{" "}
            <strong>Custo:</strong> {previewEffects.costMultiplier}× PDE
            {adjustedCostCp !== null ? ` (${R.formatCpAsCoins(adjustedCostCp)})` : ""}
            {previewEffects.weightMultiplier !== 1
              ? ` · Peso ${previewEffects.weightMultiplier}×`
              : ""}
            {previewEffects.isTierSS ? " · Tier SS (extras só Gerais/Vivo)" : ""}
          </div>
          {previewEffects.effectSummaries.length > 0 && (
            <div style={{ marginTop: "3px" }}>
              {previewEffects.effectSummaries.join(" | ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Step7Equipment() {
  const { activeChar, derived, itemsLoaded, updateActiveChar, showToast } = useApp();

  const [itemSearchInput, setItemSearchInput] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [itemCat, setItemCat] = useState("ALL");
  const [itemRarity, setItemRarity] = useState("ALL");
  const [customDraft, setCustomDraft] = useState<CustomItemDraft>(DEFAULT_CUSTOM_DRAFT);
  const [customEditorOpen, setCustomEditorOpen] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [catalogAlert, setCatalogAlert] = useState("");
  const [dmgMagicDrafts, setDmgMagicDrafts] = useState<Record<string, string>>({});
  const [expandedCatalogItems, setExpandedCatalogItems] = useState<Set<string>>(() => new Set());
  const [expandedInventoryItems, setExpandedInventoryItems] = useState<Set<string>>(() => new Set());
  const [buyingItemId, setBuyingItemId] = useState<string | null>(null);
  const [buyPriceInput, setBuyPriceInput] = useState("");
  const [buyMaterialIds, setBuyMaterialIds] = useState<string[]>([]);
  const [editingMaterialIdx, setEditingMaterialIdx] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<"catalog" | "inventory">("catalog");

  useEffect(() => {
    const t = setTimeout(() => setItemSearch(itemSearchInput), 150);
    return () => clearTimeout(t);
  }, [itemSearchInput]);

  const items = R.getData().items;
  const loaded = itemsLoaded || isItemsLoaded();
  const availableMaterials = useMemo(
    () => R.getAvailableMaterials(activeChar.sourceFilter),
    [activeChar.sourceFilter]
  );
  const hasXyleffMaterials = availableMaterials.length > 0;

  const filteredCatalog = useMemo(() => {
    const q = normSearch(itemSearch);
    return items
      .filter((it) => {
        if (itemCat !== "ALL" && it.category !== itemCat) return false;
        const itRarity = it.rarity || "none";
        if (itemRarity !== "ALL" && itRarity !== itemRarity) return false;
        if (q) {
          const itOut = I.tItem(it);
          if (!normSearch(it.name).includes(q) && !normSearch(itOut.name).includes(q)) return false;
        }
        return true;
      })
      .slice(0, 80);
  }, [items, itemCat, itemRarity, itemSearch]);

  if (!loaded) {
    return (
      <div className="panel">
        <p className="muted">Carregando catálogo de equipamentos...</p>
      </div>
    );
  }

  const cls = derived.cls;
  const bg = derived.bg;
  const gearMode = activeChar.startingGearMode || "equipment";
  const parsedGear = R.parseStartingEquipment(cls);
  const wealthCfg = cls ? R.STARTING_WEALTH[cls.name] : null;
  const dmgTier = R.getHigherLevelWealthTier(activeChar.level);
  const totalCp = R.getTotalCurrencyCp(activeChar.currency);

  const toggleSetKey = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, key: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderWildcardPickers = (pickers: R.WildcardPicker[], prefix: string) => {
    if (!pickers || !pickers.length) return null;
    return (
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", margin: "6px 0 4px 22px" }}>
        {pickers.map((pk) => {
          const list = R.getItemsForPickerKind(pk.kind);
          const pickKey = `${prefix}_${pk.suffix}`;
          const cur = activeChar.startingGearSubPicks?.[pickKey] || "";
          return (
            <div key={pickKey} style={{ minWidth: 0, flex: "1 1 170px" }}>
              <label className="field-label" style={{ fontSize: "10.5px" }}>
                {pk.label}
              </label>
              <select
                data-gear-subpick={pickKey}
                aria-label={`Escolher ${pk.label}`}
                value={cur}
                onChange={(e) => {
                  const val = e.target.value;
                  updateActiveChar((prev) => ({
                    ...prev,
                    startingGearSubPicks: {
                      ...(prev.startingGearSubPicks || {}),
                      [pickKey]: val,
                    },
                  }));
                }}
              >
                <option value="">-- Escolher {pk.label} --</option>
                {list.map((it) => (
                  <option key={it.id} value={it.id}>
                    {I.tItem(it).name}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    );
  };

  const dmgSlots = dmgTier
    ? (dmgTier.magicItems || []).flatMap((group) =>
        Array.from({ length: group.count }, (_, idx) => {
          const i = idx + 1;
          return {
            key: `${dmgTier.tier}_${group.rarity}_${i}`,
            rarity: group.rarity,
            label: group.count > 1 ? `Item ${group.rarity} ${i}` : `Item ${group.rarity}`,
          };
        })
      )
    : [];

  const openDmgSlotsCount = dmgSlots.filter(
    (s) => !activeChar.equipment.some((e) => e.dmgSlotKey === s.key)
  ).length;

  const handleBuyItem = (itemId: string, customCostCp?: number, materialIds?: string[]) => {
    const it = R.getItemById(itemId);
    if (!it) return;
    const cleanMatIds = (materialIds || []).filter(Boolean).slice(0, R.MAX_ITEM_MATERIALS);
    const selectedMats = cleanMatIds
      .map((id) => R.getMaterialById(id))
      .filter((m): m is SpecialMaterial => Boolean(m));
    const pricing = R.getItemPricingInfo(it);
    const baseCostCp = customCostCp ?? pricing.costCp;
    const costCp =
      customCostCp !== undefined
        ? customCostCp
        : selectedMats.length > 0
          ? R.getMaterialAdjustedCostCp(baseCostCp, selectedMats)
          : baseCostCp;
    if (costCp === null || costCp <= 0) return;
    const res = R.deductCurrencyCp(activeChar.currency, costCp);
    if (!res.ok) {
      const msg = `Saldo insuficiente para comprar "${I.tItem(it).name}" (${R.formatCpAsCoins(costCp)}). Faltam ${R.formatCpAsCoins(res.missingCp)}.`;
      setCatalogAlert(msg);
      showToast(msg);
      return;
    }
    setCatalogAlert("");
    setBuyingItemId(null);
    setBuyPriceInput("");
    setBuyMaterialIds([]);
    const matKey = cleanMatIds.join(",");
    updateActiveChar((prev) => {
      const existingIdx = prev.equipment.findIndex(
        (e) => e.id === it.id && R.getItemMaterialIds(e).join(",") === matKey
      );
      let nextEq: EquipmentItem[];
      if (existingIdx >= 0) {
        nextEq = prev.equipment.map((e, i) =>
          i === existingIdx
            ? {
                ...e,
                qty: (e.qty || 1) + 1,
                purchasedQty: (e.purchasedQty || 0) + 1,
                unitCostCp: costCp,
              }
            : e
        );
      } else {
        const newItem: EquipmentItem = {
          ...it,
          uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          qty: 1,
          purchasedQty: 1,
          unitCostCp: costCp,
          equipped: it.category === "weapon" || it.category === "armor",
        };
        if (cleanMatIds.length > 0) {
          newItem.materialIds = cleanMatIds;
          newItem.materialId = cleanMatIds[0];
        }
        nextEq = [...prev.equipment, newItem];
      }
      return { ...prev, currency: res.currency, equipment: nextEq };
    });
    const matSuffix =
      selectedMats.length > 0 ? ` [${R.formatMaterialNamesLabel(selectedMats)}]` : "";
    showToast(`Comprado: ${I.tItem(it).name}${matSuffix} (-${R.formatCpAsCoins(costCp)})`);
  };

  const handleAddItem = (itemId: string) => {
    const it = R.getItemById(itemId);
    if (!it) return;
    setCatalogAlert("");
    updateActiveChar((prev) => {
      const existingIdx = prev.equipment.findIndex(
        (e) => e.id === it.id && R.getItemMaterialIds(e).length === 0
      );
      const nextEq =
        existingIdx >= 0
          ? prev.equipment.map((e, i) =>
              i === existingIdx ? { ...e, qty: (e.qty || 1) + 1 } : e
            )
          : [
              ...prev.equipment,
              {
                ...it,
                uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
                qty: 1,
                equipped: it.category === "weapon" || it.category === "armor",
              },
            ];
      return { ...prev, equipment: nextEq };
    });
  };

  const handleAddDmgSlot = (slotKey: string, rarity: string) => {
    const itemId = (dmgMagicDrafts[slotKey] || "").trim();
    if (!itemId) return;
    const it = R.getItemById(itemId);
    if (!it) return;
    if (activeChar.equipment.some((e) => e.dmgSlotKey === slotKey)) return;

    updateActiveChar((prev) => {
      if (prev.equipment.some((e) => e.dmgSlotKey === slotKey)) return prev;
      return {
        ...prev,
        equipment: [
          ...prev.equipment,
          {
            ...it,
            uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            magic: true,
            dmgSlotKey: slotKey,
            qty: 1,
            equipped: it.category === "weapon" || it.category === "armor",
          },
        ],
      };
    });
    setDmgMagicDrafts((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
    showToast(`Item mágico "${I.tItem(it).name}" (${rarity}) adicionado ao inventário!`);
  };

  const handleAddAllDmgSlots = () => {
    const toAdd: EquipmentItem[] = [];
    const consumedKeys: string[] = [];
    for (const slot of dmgSlots) {
      if (activeChar.equipment.some((e) => e.dmgSlotKey === slot.key)) continue;
      const itemId = (dmgMagicDrafts[slot.key] || "").trim();
      if (!itemId) continue;
      const it = R.getItemById(itemId);
      if (!it) continue;
      toAdd.push({
        ...it,
        uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + toAdd.length,
        magic: true,
        dmgSlotKey: slot.key,
        qty: 1,
        equipped: it.category === "weapon" || it.category === "armor",
      });
      consumedKeys.push(slot.key);
    }
    if (toAdd.length === 0) return;

    updateActiveChar((prev) => ({
      ...prev,
      equipment: [...prev.equipment, ...toAdd],
    }));
    setDmgMagicDrafts((prev) => {
      const next = { ...prev };
      for (const k of consumedKeys) delete next[k];
      return next;
    });
    showToast(
      `${toAdd.length} ${
        toAdd.length === 1 ? "item mágico adicionado" : "itens mágicos adicionados"
      } ao inventário!`
    );
  };

  const buildCustomItemData = (draft: CustomItemDraft, existing?: EquipmentItem): EquipmentItem => {
    const parsedWeight = parseFloat(String(draft.weight || "").replace(",", "."));
    const weight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : undefined;
    const rarity = draft.rarity && draft.rarity !== "none" ? draft.rarity : undefined;
    const attunement = draft.attunement ? true : undefined;
    const description = draft.description.trim() || undefined;
    const bonusNum = parseInt(draft.bonusMagic, 10) || 0;

    const base: EquipmentItem = {
      uid: existing?.uid || Date.now().toString(36),
      id: existing?.id || "custom_" + Date.now(),
      name: draft.name.trim(),
      category: draft.category,
      qty: existing?.qty || 1,
      equipped: existing?.equipped ?? false,
      attuned: attunement ? existing?.attuned ?? false : false,
      custom: true,
      weight,
      rarity,
      attunement,
      description,
    };

    if (draft.category === "weapon") {
      base.type = draft.weaponRange === "ranged" ? "Ranged Weapon" : "Melee Weapon";
      base.weaponCategory = draft.weaponCategory;
      base.dmg1 = draft.dmg1.trim() || "1d6";
      base.dmg2 = draft.dmg2.trim() || undefined;
      base.dmgType = draft.dmgType.trim() || undefined;
      base.properties = draft.properties.length > 0 ? [...draft.properties] : undefined;
      if (bonusNum > 0) base.bonusWeapon = bonusNum;
    } else if (draft.category === "armor") {
      base.armorType = draft.armorType;
      const parsedAc = parseInt(draft.ac, 10);
      base.ac = Number.isFinite(parsedAc) && parsedAc > 0 ? parsedAc : draft.armorType === "S" ? 2 : 11;
      if (bonusNum > 0) base.bonusAc = bonusNum;
    } else if (bonusNum > 0) {
      base.bonusAc = bonusNum;
    }

    return base;
  };

  const resetCustomEditor = () => {
    setCustomDraft(DEFAULT_CUSTOM_DRAFT);
    setEditingItemIndex(null);
  };

  const handleSaveCustomItem = () => {
    if (!customDraft.name.trim()) return;
    if (editingItemIndex !== null) {
      updateActiveChar((prev) => ({
        ...prev,
        equipment: prev.equipment.map((item, i) =>
          i === editingItemIndex ? buildCustomItemData(customDraft, item) : item
        ),
      }));
      showToast(`Item "${customDraft.name.trim()}" atualizado.`);
    } else {
      updateActiveChar((prev) => ({
        ...prev,
        equipment: [...prev.equipment, buildCustomItemData(customDraft)],
      }));
      showToast(`Item "${customDraft.name.trim()}" criado no inventário.`);
    }
    resetCustomEditor();
    setCustomEditorOpen(false);
  };

  const startEditCustomItem = (idx: number, eq: EquipmentItem) => {
    const isRanged = (eq.type || "").toLowerCase().includes("ranged");
    const bonusMagic =
      eq.category === "weapon"
        ? String(eq.bonusWeapon ?? eq.bonusAttack ?? 0)
        : String(eq.bonusAc ?? 0);
    setCustomDraft({
      name: eq.name || "",
      category: eq.category || "gear",
      weight: eq.weight !== undefined && eq.weight !== null ? String(eq.weight) : "",
      rarity: eq.rarity || "none",
      attunement: Boolean(eq.attunement),
      description: eq.description || "",
      weaponCategory: eq.weaponCategory === "martial" ? "martial" : "simple",
      weaponRange: isRanged ? "ranged" : "melee",
      dmg1: eq.dmg1 || "1d6",
      dmg2: eq.dmg2 || "",
      dmgType: eq.dmgType || "cortante",
      properties: Array.isArray(eq.properties) ? [...eq.properties] : [],
      armorType: (eq.armorType as "LA" | "MA" | "HA" | "S") || "LA",
      ac: eq.ac !== undefined && eq.ac !== null ? String(eq.ac) : "11",
      bonusMagic,
    });
    setEditingItemIndex(idx);
    setCustomEditorOpen(true);
  };

  return (
    <>
      {(cls || bg) && (
        <div className="panel">
          <div className="panel-title">
            <span>Equipamento Inicial vs. Ouro Inicial</span>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                className={`btn btn-sm ${gearMode === "equipment" ? "btn-primary" : "btn-secondary"}`}
                data-gear-mode="equipment"
                onClick={() =>
                  updateActiveChar((prev) => ({ ...prev, startingGearMode: "equipment" }))
                }
              >
                Equipamento da Classe
              </button>
              <button
                type="button"
                className={`btn btn-sm ${gearMode === "gold" ? "btn-primary" : "btn-secondary"}`}
                data-gear-mode="gold"
                onClick={() => updateActiveChar((prev) => ({ ...prev, startingGearMode: "gold" }))}
              >
                Ouro Inicial (PHB)
              </button>
            </div>
          </div>

          {gearMode === "equipment" ? (
            <>
              {parsedGear.map((grp) => {
                if (grp.type === "fixed") {
                  return (
                    <div className="choice-group" key={grp.index}>
                      <div>
                        <strong>Item fixo:</strong> {grp.text}
                      </div>
                      {renderWildcardPickers(grp.pickers, String(grp.index))}
                    </div>
                  );
                }
                const chosenKey =
                  activeChar.startingGearChoices?.[String(grp.index)] || grp.options[0]?.key;
                return (
                  <div className="choice-group" key={grp.index}>
                    <div className="field-label" style={{ marginBottom: "4px" }}>
                      Escolha uma opção:
                    </div>
                    {grp.options.map((opt) => {
                      const active = chosenKey === opt.key;
                      return (
                        <div key={opt.key}>
                          <label className="choice-opt">
                            <input
                              type="radio"
                              name={`gear-grp-${grp.index}`}
                              data-gear-choice={grp.index}
                              value={opt.key}
                              checked={active}
                              onChange={() =>
                                updateActiveChar((prev) => ({
                                  ...prev,
                                  startingGearChoices: {
                                    ...(prev.startingGearChoices || {}),
                                    [String(grp.index)]: opt.key,
                                  },
                                }))
                              }
                            />
                            <span>
                              <strong>({opt.key})</strong> {opt.text}
                            </span>
                          </label>
                          {active && renderWildcardPickers(opt.pickers, `${grp.index}_${opt.key}`)}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {bg?.equipment && (
                <div className="text-secondary" style={{ fontSize: "12.5px", margin: "8px 0" }}>
                  <strong>Do Antecedente ({bg.name}):</strong> {bg.equipment}
                </div>
              )}

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  id="btn-apply-chosen-gear"
                  onClick={() => {
                    const { items: resolvedItems, bgGp } = R.resolveEquipmentEntries(
                      activeChar,
                      cls,
                      bg
                    );
                    updateActiveChar((prev) => {
                      const keptMagic = (prev.equipment || []).filter((e) => e.magic);
                      const nextCurrency =
                        bgGp > 0
                          ? { ...(prev.currency || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }), gp: bgGp }
                          : prev.currency;
                      return {
                        ...prev,
                        equipment: [...resolvedItems, ...keptMagic],
                        currency: nextCurrency,
                      };
                    });
                    showToast(
                      `${resolvedItems.length} itens aplicados ao inventário${
                        bgGp ? ` + ${bgGp} PO do antecedente` : ""
                      }!`
                    );
                  }}
                >
                  Aplicar Equipamento Escolhido ao Inventário
                </button>
              </div>
            </>
          ) : (
            <div
              style={{
                background: "var(--bg-input)",
                padding: "12px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {wealthCfg && cls ? (
                <>
                  <div style={{ marginBottom: "10px" }}>
                    Pela regra opcional do PHB, um(a) <strong>{cls.name}</strong> começa com{" "}
                    <strong>{wealthCfg.label}</strong> (média: {wealthCfg.avg} PO) para comprar seus
                    equipamentos no catálogo abaixo.
                  </div>
                  <div
                    style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
                  >
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      id="btn-roll-wealth"
                      onClick={() => {
                        const res = R.rollStartingWealth(cls.name);
                        setCatalogAlert("");
                        updateActiveChar((prev) => ({
                          ...prev,
                          lastWealthRoll: res,
                          currency: { cp: 0, sp: 0, ep: 0, gp: res.total, pp: 0 },
                        }));
                        showToast(`Ouro inicial rolado: ${res.total} PO!`);
                      }}
                    >
                      Rolar {wealthCfg.label}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      id="btn-avg-wealth"
                      onClick={() => {
                        setCatalogAlert("");
                        updateActiveChar((prev) => ({
                          ...prev,
                          lastWealthRoll: null,
                          currency: { cp: 0, sp: 0, ep: 0, gp: wealthCfg.avg, pp: 0 },
                        }));
                        showToast(`Ouro inicial definido para a média: ${wealthCfg.avg} PO!`);
                      }}
                    >
                      Usar Média ({wealthCfg.avg} PO)
                    </button>
                    {activeChar.lastWealthRoll && (
                      <span className="badge badge-gold">
                        Última rolagem: {activeChar.lastWealthRoll.total} PO (
                        {activeChar.lastWealthRoll.rolls.join(" + ")})
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <p className="muted">
                  Selecione uma Classe na Etapa 4 para ver a fórmula de Ouro Inicial.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {dmgTier && (
        <div className="panel">
          <div className="panel-title">
            <span>
              Riqueza Inicial de Nível {activeChar.level} (DMG 2014 — {dmgTier.labelTier})
            </span>
            <span className="badge badge-gold">{dmgTier.formulaLabel}</span>
          </div>
          <div className="text-secondary" style={{ fontSize: "13px", marginBottom: "10px" }}>
            Pela tabela do DMG 2014, além do equipamento/ouro inicial normal, personagens de{" "}
            <strong>{dmgTier.labelTier}</strong> recebem <strong>{dmgTier.formulaLabel}</strong>{" "}
            (média: {dmgTier.avg.toLocaleString("pt-BR")} PO). O valor aplicado é somado ao seu ouro
            atual.
          </div>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: "12px",
            }}
          >
            <button
              type="button"
              className="btn btn-sm btn-primary"
              id="btn-roll-dmg-wealth"
              onClick={() => {
                const res = R.rollHigherLevelWealth(activeChar.level);
                if (!res) return;
                setCatalogAlert("");
                const nextGp = (Number(activeChar.currency?.gp) || 0) + res.total;
                updateActiveChar((prev) => ({
                  ...prev,
                  lastDmgWealthRoll: { ...res, isAvg: false },
                  currency: {
                    ...(prev.currency || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }),
                    gp: (Number(prev.currency?.gp) || 0) + res.total,
                  },
                }));
                showToast(
                  `+${res.total.toLocaleString("pt-BR")} PO (DMG) somados! Total: ${nextGp.toLocaleString("pt-BR")} PO.`
                );
              }}
            >
              Rolar e Somar ({dmgTier.formulaLabel})
            </button>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              id="btn-avg-dmg-wealth"
              onClick={() => {
                setCatalogAlert("");
                const nextGp = (Number(activeChar.currency?.gp) || 0) + dmgTier.avg;
                updateActiveChar((prev) => ({
                  ...prev,
                  lastDmgWealthRoll: {
                    tier: dmgTier.tier,
                    baseGp: dmgTier.baseGp,
                    rolls: [],
                    bonusGp: dmgTier.avg - dmgTier.baseGp,
                    total: dmgTier.avg,
                    isAvg: true,
                  },
                  currency: {
                    ...(prev.currency || { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }),
                    gp: (Number(prev.currency?.gp) || 0) + dmgTier.avg,
                  },
                }));
                showToast(
                  `+${dmgTier.avg.toLocaleString("pt-BR")} PO (média DMG) somados! Total: ${nextGp.toLocaleString("pt-BR")} PO.`
                );
              }}
            >
              Somar Média ({dmgTier.avg.toLocaleString("pt-BR")} PO)
            </button>
            {activeChar.lastDmgWealthRoll && (
              <span className="badge badge-gold">
                {activeChar.lastDmgWealthRoll.isAvg
                  ? `Última aplicação (média): +${activeChar.lastDmgWealthRoll.total.toLocaleString("pt-BR")} PO`
                  : `Última rolagem (${activeChar.lastDmgWealthRoll.tier}): +${activeChar.lastDmgWealthRoll.total.toLocaleString("pt-BR")} PO (${activeChar.lastDmgWealthRoll.baseGp} + ${activeChar.lastDmgWealthRoll.rolls.join("+")} × ${dmgTier.mult})`}
              </span>
            )}
          </div>

          <div style={{ paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <strong style={{ fontSize: "12.5px" }}>Itens Mágicos Sugeridos:</strong>
              {dmgTier.magicItems.map((m) => (
                <span key={m.label} className="badge badge-gold">
                  {m.label}
                </span>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {dmgSlots.map((slot) => {
                const addedItem = activeChar.equipment.find((e) => e.dmgSlotKey === slot.key);
                if (addedItem) {
                  return (
                    <div
                      key={slot.key}
                      style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
                    >
                      <span
                        className="badge badge-gold"
                        style={{ minWidth: "120px", textAlign: "center" }}
                      >
                        {slot.label}
                      </span>
                      <span className="badge badge-green">✓ {I.tItem(addedItem).name}</span>
                      <span className="muted" style={{ fontSize: "11.5px" }}>
                        (remova do inventário para alterar)
                      </span>
                    </div>
                  );
                }
                const rarityKey = RARITY_KEY_MAP[slot.rarity] || "uncommon";
                const pool = items
                  .filter((it) => (it.rarity || "none") === rarityKey)
                  .slice()
                  .sort((a, b) => I.tItem(a).name.localeCompare(I.tItem(b).name, "pt-BR"));
                const selectedId = dmgMagicDrafts[slot.key] || "";
                return (
                  <div
                    key={slot.key}
                    style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
                  >
                    <span
                      className="badge badge-gold"
                      style={{ minWidth: "120px", textAlign: "center" }}
                    >
                      {slot.label}
                    </span>
                    <select
                      data-dmg-slot-select={slot.key}
                      aria-label={slot.label}
                      style={{ flex: "1 1 200px", minWidth: 0 }}
                      value={selectedId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDmgMagicDrafts((prev) => ({ ...prev, [slot.key]: val }));
                      }}
                    >
                      <option value="">-- Selecione um item ({slot.rarity}) --</option>
                      {pool.map((it) => (
                        <option key={it.id} value={it.id}>
                          {I.tItem(it).name} ({it.source})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      data-dmg-slot-add={slot.key}
                      data-dmg-slot-rarity={slot.rarity}
                      onClick={() => handleAddDmgSlot(slot.key, slot.rarity)}
                    >
                      + Adicionar
                    </button>
                  </div>
                );
              })}
            </div>

            {openDmgSlotsCount > 1 && (
              <div style={{ marginTop: "10px" }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  id="btn-add-all-dmg-magic-items"
                  onClick={handleAddAllDmgSlots}
                >
                  Adicionar Todos Selecionados
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="tabs mobile-split-tabs" role="tablist" aria-label="Alternar entre Catálogo e Inventário">
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "catalog"}
          className={`tab-btn${mobilePane === "catalog" ? " active" : ""}`}
          data-equipment-pane-tab="catalog"
          onClick={() => setMobilePane("catalog")}
        >
          Catálogo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePane === "inventory"}
          className={`tab-btn${mobilePane === "inventory" ? " active" : ""}`}
          data-equipment-pane-tab="inventory"
          onClick={() => setMobilePane("inventory")}
        >
          Inventário <span className="badge badge-gold" style={{ marginLeft: "6px" }}>{activeChar.equipment.length}</span>
        </button>
      </div>

      <div className="split-view mobile-tabbed-split" data-mobile-pane={mobilePane}>
        {/* Catalog Panel */}
        <div className="panel" data-pane="catalog">
          <div className="panel-title">
            <span>Catálogo de Equipamentos (5e 2014)</span>
            <span
              className={`badge ${totalCp > 0 ? "badge-gold" : ""}`}
              id="catalog-balance-badge"
            >
              Saldo: {R.formatCpAsCoins(totalCp)}
            </span>
          </div>

          <search className="filter-bar" aria-label="Filtrar equipamentos">
            <input
              type="search"
              id="item-search"
              aria-label="Buscar arma, armadura ou item"
              placeholder="Buscar arma, armadura ou item..."
              value={itemSearchInput}
              onChange={(e) => setItemSearchInput(e.target.value)}
            />
            <select
              id="item-cat-filter"
              aria-label="Filtrar categoria de equipamento"
              value={itemCat}
              onChange={(e) => setItemCat(e.target.value)}
            >
              <option value="ALL">Todas categorias</option>
              <option value="weapon">Armas</option>
              <option value="armor">Armaduras &amp; Escudos</option>
              <option value="gear">Itens &amp; Ferramentas</option>
            </select>
            <select
              id="item-rarity-filter"
              aria-label="Filtrar raridade do item"
              value={itemRarity}
              onChange={(e) => setItemRarity(e.target.value)}
            >
              <option value="ALL">Todas raridades</option>
              <option value="none">Não mágico</option>
              <option value="common">Comum</option>
              <option value="uncommon">Incomum</option>
              <option value="rare">Raro</option>
              <option value="very rare">Muito Raro</option>
              <option value="legendary">Lendário</option>
              <option value="artifact">Artefato</option>
              <option value="varies">Variável</option>
              <option value="unknown (magic)">Mágico (Desconhecida)</option>
              <option value="unknown">Desconhecida</option>
            </select>
          </search>

          {catalogAlert && (
            <div className="catalog-alert" role="alert">
              <span>{catalogAlert}</span>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                id="btn-dismiss-catalog-alert"
                aria-label="Fechar alerta"
                onClick={() => setCatalogAlert("")}
              >
                ✕
              </button>
            </div>
          )}

          <div
            className="scroll-list table-scroll"
            tabIndex={0}
            role="region"
            aria-label="Catálogo de equipamentos"
            style={{ maxHeight: "420px" }}
          >
            <table className="list-table responsive-stack-table">
              <caption className="visually-hidden">Catálogo de equipamentos</caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Detalhes</th>
                  <th scope="col">Preço</th>
                  <th scope="col">
                    <span className="visually-hidden">Ação</span>
                  </th>
                </tr>
              </thead>
              <tbody id="item-catalog-tbody">
                {filteredCatalog.map((it) => {
                  const itOut = I.tItem(it);
                  const expanded = expandedCatalogItems.has(it.id);
                  const detail =
                    it.category === "weapon"
                      ? `${it.dmg1 || "-"} ${it.dmgType || ""} (${
                          (it.properties || []).join(", ") || "Normal"
                        })`
                      : it.category === "armor"
                        ? `CA ${it.ac}${
                            it.armorType === "S"
                              ? " (+2 Escudo)"
                              : ` (${I.tItemType(it.type)})`
                          }`
                        : I.tItemType(it.type);
                  const rarityTag =
                    it.rarity && it.rarity !== "none" ? ` · ${I.tItemRarity(it.rarity)}` : "";
                  const attuneTag = it.attunement ? " · Sintonização" : "";
                  const pricing = R.getItemPricingInfo(it);
                  const costCp = pricing.costCp;
                  const canAfford = costCp !== null && totalCp >= costCp;
                  const isBuyingInline = buyingItemId === it.id;
                  const buySelectedMats = isBuyingInline
                    ? buyMaterialIds
                        .map((id) => R.getMaterialById(id))
                        .filter((m): m is SpecialMaterial => Boolean(m))
                    : [];
                  const customBaseCp =
                    isBuyingInline && pricing.kind === "suggested"
                      ? R.parseFlexiblePriceCp(buyPriceInput)
                      : costCp;
                  const finalBuyCostCp =
                    isBuyingInline && customBaseCp !== null
                      ? buySelectedMats.length > 0
                        ? R.getMaterialAdjustedCostCp(customBaseCp, buySelectedMats)
                        : customBaseCp
                      : null;

                  return (
                    <Fragment key={it.id}>
                      <tr>
                        <td className="stack-card-title" data-label="Item">
                          <strong>{itOut.name}</strong>
                          <div className="muted" style={{ fontSize: "11px" }}>
                            <BookTag source={it.source} />
                            {rarityTag}
                            {attuneTag}
                          </div>
                        </td>
                        <td className="text-secondary" data-label="Detalhes">{detail}</td>
                        <td
                          data-label="Preço"
                          className={
                            pricing.kind === "official"
                              ? "item-price"
                              : pricing.kind === "suggested"
                                ? "item-price-suggested"
                                : "muted"
                          }
                        >
                          {pricing.kind === "suggested" ? (
                            <>
                              <div>{pricing.label}</div>
                              <div className="price-suggested-meta">
                                <span className="price-suggested-badge">Sugerido</span>
                                {pricing.range ? ` · ${pricing.range}` : ""}
                                {pricing.isConsumableDiscount ? " (50%)" : ""}
                              </div>
                            </>
                          ) : (
                            pricing.label
                          )}
                        </td>
                        <td className="stack-card-actions" data-label="Ações">
                          <div className="catalog-actions">
                            {Boolean(itOut.description) && (
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                data-toggle-catalog-item={it.id}
                                onClick={() => toggleSetKey(setExpandedCatalogItems, it.id)}
                              >
                                {expanded ? "Ocultar" : "Detalhes"}
                              </button>
                            )}
                            {costCp !== null && (
                              <>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    canAfford ? "btn-primary" : "btn-secondary btn-insufficient"
                                  }`}
                                  data-buy-item={it.id}
                                  title={
                                    pricing.kind === "suggested"
                                      ? `Comprar com preço sugerido (${pricing.label})`
                                      : canAfford
                                        ? `Comprar por ${pricing.label}`
                                        : `Saldo insuficiente (${pricing.label})`
                                  }
                                  onClick={() => {
                                    if (pricing.kind === "suggested") {
                                      if (buyingItemId === it.id) {
                                        setBuyingItemId(null);
                                        setBuyMaterialIds([]);
                                      } else {
                                        setBuyingItemId(it.id);
                                        setBuyMaterialIds([]);
                                        setBuyPriceInput(
                                          it.suggestedValue || R.formatCpAsCoins(costCp)
                                        );
                                      }
                                    } else {
                                      handleBuyItem(it.id);
                                    }
                                  }}
                                >
                                  Comprar
                                </button>
                                {hasXyleffMaterials && pricing.kind !== "suggested" && (
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${
                                      isBuyingInline ? "btn-primary" : "btn-secondary"
                                    }`}
                                    data-buy-with-material={it.id}
                                    title="Comprar escolhendo materiais especiais (Xyleff)"
                                    onClick={() => {
                                      if (buyingItemId === it.id) {
                                        setBuyingItemId(null);
                                        setBuyMaterialIds([]);
                                      } else {
                                        setBuyingItemId(it.id);
                                        setBuyMaterialIds([]);
                                      }
                                    }}
                                  >
                                    ⚒ Material
                                  </button>
                                )}
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              data-add-item={it.id}
                              title="Adicionar gratuitamente ao inventário"
                              onClick={() => handleAddItem(it.id)}
                            >
                              + Add
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isBuyingInline && (
                        <tr className="item-buy-row">
                          <td colSpan={4} style={{ paddingTop: "6px", paddingBottom: "8px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                              {hasXyleffMaterials && (
                                <MaterialSelector
                                  selectedIds={buyMaterialIds}
                                  onChange={setBuyMaterialIds}
                                  availableMaterials={availableMaterials}
                                  item={it}
                                  baseCostCp={customBaseCp}
                                  sourceFilter={activeChar.sourceFilter}
                                />
                              )}
                              <div className="item-buy-inline">
                                {pricing.kind === "suggested" ? (
                                  <>
                                    <span className="muted" style={{ fontSize: "12px" }}>
                                      Valor base ajustável
                                      {pricing.range ? ` (${pricing.range})` : ""}:
                                    </span>
                                    <input
                                      type="text"
                                      className="field-input item-buy-input"
                                      data-buy-price-input={it.id}
                                      aria-label={`Preço de compra para ${itOut.name}`}
                                      value={buyPriceInput}
                                      onChange={(e) => setBuyPriceInput(e.target.value)}
                                      placeholder="Ex: 250 gp"
                                    />
                                  </>
                                ) : (
                                  <span className="muted" style={{ fontSize: "12px" }}>
                                    Total:{" "}
                                    <strong>
                                      {finalBuyCostCp !== null
                                        ? R.formatCpAsCoins(finalBuyCostCp)
                                        : pricing.label}
                                    </strong>
                                  </span>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  data-confirm-buy={it.id}
                                  disabled={finalBuyCostCp === null || finalBuyCostCp <= 0}
                                  onClick={() => {
                                    if (finalBuyCostCp !== null) {
                                      handleBuyItem(it.id, finalBuyCostCp, buyMaterialIds);
                                    }
                                  }}
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  data-cancel-buy={it.id}
                                  onClick={() => {
                                    setBuyingItemId(null);
                                    setBuyMaterialIds([]);
                                  }}
                                >
                                  Cancelar
                                </button>
                                {finalBuyCostCp !== null && finalBuyCostCp > totalCp && (
                                  <span className="muted" style={{ fontSize: "12px" }}>
                                    Saldo insuficiente (faltam{" "}
                                    {R.formatCpAsCoins(finalBuyCostCp - totalCp)})
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                      {expanded && Boolean(itOut.description) && (
                        <tr className="item-desc-row">
                          <td colSpan={4} style={{ paddingTop: "6px", paddingBottom: "10px" }}>
                            <div className="trait-text">{itOut.description}</div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            style={{
              marginTop: "14px",
              paddingTop: "12px",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="text"
                id="custom-item-name"
                placeholder="Item personalizado..."
                value={customDraft.name}
                style={{ flex: 2, minWidth: "160px" }}
                onChange={(e) =>
                  setCustomDraft((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <select
                id="custom-item-cat"
                style={{ flex: 1, minWidth: "120px" }}
                value={customDraft.category}
                onChange={(e) => {
                  const cat = e.target.value;
                  setCustomDraft((prev) => ({
                    ...prev,
                    category: cat,
                    ac:
                      cat === "armor" && !prev.ac
                        ? prev.armorType === "S"
                          ? "2"
                          : "11"
                        : prev.ac,
                  }));
                }}
              >
                <option value="gear">Equipamento</option>
                <option value="weapon">Arma</option>
                <option value="armor">Armadura</option>
              </select>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                id="btn-toggle-custom-editor"
                onClick={() => setCustomEditorOpen((v) => !v)}
              >
                {customEditorOpen ? "Ocultar Opções" : "Editor Completo"}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                id="btn-add-custom-item"
                onClick={handleSaveCustomItem}
              >
                {editingItemIndex !== null ? "Salvar Item" : "Criar Item"}
              </button>
              {editingItemIndex !== null && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    resetCustomEditor();
                    setCustomEditorOpen(false);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>

            {customEditorOpen && (
              <div className="custom-item-editor" id="custom-item-editor">
                <div className="custom-item-grid">
                  <div>
                    <label className="field-label" htmlFor="custom-item-weight">
                      Peso (lb)
                    </label>
                    <input
                      type="number"
                      id="custom-item-weight"
                      min={0}
                      step={0.1}
                      placeholder="Ex: 3"
                      value={customDraft.weight}
                      onChange={(e) =>
                        setCustomDraft((prev) => ({ ...prev, weight: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="custom-item-rarity">
                      Raridade
                    </label>
                    <select
                      id="custom-item-rarity"
                      value={customDraft.rarity}
                      onChange={(e) =>
                        setCustomDraft((prev) => ({ ...prev, rarity: e.target.value }))
                      }
                    >
                      {CUSTOM_RARITIES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="field-label" htmlFor="custom-item-bonus">
                      Bônus Mágico
                    </label>
                    <select
                      id="custom-item-bonus"
                      value={customDraft.bonusMagic}
                      onChange={(e) =>
                        setCustomDraft((prev) => ({ ...prev, bonusMagic: e.target.value }))
                      }
                    >
                      <option value="0">Nenhum (+0)</option>
                      <option value="1">+1</option>
                      <option value="2">+2</option>
                      <option value="3">+3</option>
                    </select>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: "6px" }}>
                    <label className="custom-item-prop-label">
                      <input
                        type="checkbox"
                        id="custom-item-attunement"
                        checked={customDraft.attunement}
                        onChange={(e) =>
                          setCustomDraft((prev) => ({ ...prev, attunement: e.target.checked }))
                        }
                      />
                      Requer Sintonização
                    </label>
                  </div>
                </div>

                {customDraft.category === "weapon" && (
                  <div style={{ marginTop: "10px" }}>
                    <div className="custom-item-grid">
                      <div>
                        <label className="field-label" htmlFor="custom-weapon-cat">
                          Categoria da Arma
                        </label>
                        <select
                          id="custom-weapon-cat"
                          value={customDraft.weaponCategory}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({
                              ...prev,
                              weaponCategory: e.target.value as "simple" | "martial",
                            }))
                          }
                        >
                          <option value="simple">Simples</option>
                          <option value="martial">Marcial</option>
                        </select>
                      </div>
                      <div>
                        <label className="field-label" htmlFor="custom-weapon-range">
                          Alcance
                        </label>
                        <select
                          id="custom-weapon-range"
                          value={customDraft.weaponRange}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({
                              ...prev,
                              weaponRange: e.target.value as "melee" | "ranged",
                            }))
                          }
                        >
                          <option value="melee">Corpo a Corpo</option>
                          <option value="ranged">À Distância</option>
                        </select>
                      </div>
                      <div>
                        <label className="field-label" htmlFor="custom-weapon-dmg1">
                          Dano (1M)
                        </label>
                        <input
                          type="text"
                          id="custom-weapon-dmg1"
                          placeholder="Ex: 1d8"
                          value={customDraft.dmg1}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({ ...prev, dmg1: e.target.value }))
                          }
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="custom-weapon-dmg2">
                          Dano 2M (Versátil)
                        </label>
                        <input
                          type="text"
                          id="custom-weapon-dmg2"
                          placeholder="Ex: 1d10"
                          value={customDraft.dmg2}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({ ...prev, dmg2: e.target.value }))
                          }
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="custom-weapon-dmgtype">
                          Tipo de Dano
                        </label>
                        <input
                          type="text"
                          id="custom-weapon-dmgtype"
                          placeholder="Ex: cortante"
                          value={customDraft.dmgType}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({ ...prev, dmgType: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                    <div style={{ marginTop: "8px" }}>
                      <span className="field-label">Propriedades</span>
                      <div className="custom-item-props">
                        {CUSTOM_WEAPON_PROPS.map((prop) => {
                          const checked = customDraft.properties.includes(prop.id);
                          return (
                            <label key={prop.id} className="custom-item-prop-label">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const on = e.target.checked;
                                  setCustomDraft((prev) => ({
                                    ...prev,
                                    properties: on
                                      ? [...prev.properties, prop.id]
                                      : prev.properties.filter((p) => p !== prop.id),
                                  }));
                                }}
                              />
                              {prop.label}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {customDraft.category === "armor" && (
                  <div className="custom-item-grid" style={{ marginTop: "10px" }}>
                    <div>
                      <label className="field-label" htmlFor="custom-armor-type">
                        Tipo de Armadura
                      </label>
                      <select
                        id="custom-armor-type"
                        value={customDraft.armorType}
                        onChange={(e) => {
                          const armorType = e.target.value as "LA" | "MA" | "HA" | "S";
                          setCustomDraft((prev) => ({
                            ...prev,
                            armorType,
                            ac: armorType === "S" ? "2" : armorType === "HA" ? "16" : armorType === "MA" ? "14" : "11",
                          }));
                        }}
                      >
                        <option value="LA">Leve (CA + DES)</option>
                        <option value="MA">Média (CA + DES máx. 2)</option>
                        <option value="HA">Pesada (CA fixa)</option>
                        <option value="S">Escudo (+2 CA)</option>
                      </select>
                    </div>
                    <div>
                      <label className="field-label" htmlFor="custom-armor-ac">
                        CA Base
                      </label>
                      <input
                        type="number"
                        id="custom-armor-ac"
                        min={1}
                        value={customDraft.ac}
                        onChange={(e) =>
                          setCustomDraft((prev) => ({ ...prev, ac: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                )}

                <div style={{ marginTop: "10px" }}>
                  <label className="field-label" htmlFor="custom-item-desc">
                    Descrição / Efeitos
                  </label>
                  <textarea
                    id="custom-item-desc"
                    rows={2}
                    placeholder="Descrição opcional, propriedades mágicas ou anotações..."
                    value={customDraft.description}
                    onChange={(e) =>
                      setCustomDraft((prev) => ({ ...prev, description: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Inventory Panel */}
        <div className="panel" data-pane="inventory">
          <div className="panel-title">
            <span>Inventário ({activeChar.equipment.length})</span>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
              <span
                className={`badge ${derived.attunement.isOverLimit ? "badge-red" : "badge-gold"}`}
                data-attunement-counter
              >
                Sintonização: {derived.attunement.count} / {derived.attunement.limit}
              </span>
              <span className="badge badge-gold">CA Atual: {derived.ac}</span>
            </div>
          </div>

          <div className="encumbrance-box" data-encumbrance-box>
            <div className="encumbrance-header">
              <span>
                <strong>Carga:</strong>{" "}
                <span data-encumbrance-text>
                  {R.formatWeight(derived.encumbrance.totalWeightLb)} /{" "}
                  {R.formatWeight(derived.encumbrance.capacityLb)}
                </span>
                {derived.encumbrance.coinsWeightLb > 0 && (
                  <span className="muted" style={{ marginLeft: "6px", fontSize: "11px" }}>
                    (inclui {R.formatWeight(derived.encumbrance.coinsWeightLb)} em moedas)
                  </span>
                )}
              </span>
              <span
                className={`badge ${
                  derived.encumbrance.isOverencumbered ? "badge-red" : "badge-green"
                }`}
              >
                {derived.encumbrance.isOverencumbered ? "Sobrecarga" : "Normal"}
              </span>
            </div>
            <div className="encumbrance-track">
              {(() => {
                const cap = derived.encumbrance.capacityLb;
                const pct = cap > 0 ? Math.min(100, (derived.encumbrance.totalWeightLb / cap) * 100) : 100;
                const clsName = derived.encumbrance.isOverencumbered
                  ? "over-limit"
                  : pct >= 80
                  ? "near-limit"
                  : "";
                return (
                  <div
                    className={`encumbrance-fill ${clsName}`}
                    style={{ width: `${pct}%` }}
                  />
                );
              })()}
            </div>
          </div>

          <InlineWarning
            message={
              derived.encumbrance.isOverencumbered
                ? "Sobrecarga! O peso total excede a capacidade de carga do personagem."
                : null
            }
          />
          <InlineWarning
            message={
              derived.attunement.isOverLimit
                ? `Limite de sintonização excedido (${derived.attunement.count} / ${derived.attunement.limit}).`
                : null
            }
          />

          {activeChar.equipment.length === 0 ? (
            <p className="muted">
              Nenhum item no inventário. Escolha seu equipamento inicial acima ou adicione itens do
              catálogo.
            </p>
          ) : (
            <div className="table-scroll" tabIndex={0} role="region" aria-label="Inventário do personagem">
              <table className="list-table responsive-stack-table">
                <caption className="visually-hidden">Inventário do personagem</caption>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Qtd</th>
                    <th scope="col">Equipar</th>
                    <th scope="col">Sintonizar</th>
                    <th scope="col">
                      <span className="visually-hidden">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeChar.equipment.map((eq, idx) => {
                    const eqOut = I.tItem(eq);
                    const invKey = String(eq.uid || eq.id || idx);
                    const expanded = expandedInventoryItems.has(invKey);
                    const matEff = R.resolveItemMaterialEffects(eq, activeChar.sourceFilter);
                    const unitWeightLb = R.getEffectiveItemWeightLb(eq, activeChar.sourceFilter);
                    const totalItemWeightLb = Math.round(unitWeightLb * Math.max(1, eq.qty || 1) * 100) / 100;
                    const basePriceCp = R.getItemPricingInfo({
                      ...eq,
                      type: eq.type || "",
                      rarity: eq.rarity || "none",
                    }).costCp;
                    const adjustedValueCp =
                      matEff && basePriceCp !== null
                        ? R.getMaterialAdjustedCostCp(basePriceCp, matEff.materials)
                        : null;
                    const isEditingMat = editingMaterialIdx === idx;
                    return (
                      <Fragment key={invKey}>
                        <tr>
                          <td className="stack-card-title" data-label="Item">
                            <strong>{eqOut.name}</strong>
                            {matEff && (
                              <span
                                className="badge badge-gold"
                                style={{ fontSize: "10px", marginLeft: "6px" }}
                                title={matEff.effectSummaries.join(" | ")}
                              >
                                ⚒ {R.formatMaterialNamesLabel(matEff.materials)} ({R.formatMod(matEff.modifier)})
                              </span>
                            )}
                            {eq.rarity && eq.rarity !== "none" && (
                              <span
                                className="badge badge-gold"
                                style={{ fontSize: "10px", marginLeft: "6px" }}
                              >
                                {I.tItemRarity(eq.rarity)}
                              </span>
                            )}
                            {(eq.purchasedQty || 0) > 0 && (
                              <span
                                className="badge badge-green"
                                style={{ fontSize: "10px", marginLeft: "6px" }}
                                title="Item comprado — ao remover, o valor será estornado automaticamente"
                              >
                                Comprado
                                {eq.purchasedQty! > 1 ? ` ×${eq.purchasedQty}` : ""}
                              </span>
                            )}
                            {eq.category === "weapon" && (
                              <div className="muted" style={{ fontSize: "11px" }}>
                                {eq.dmg1 || ""} {eq.dmgType || ""}
                              </div>
                            )}
                            {eq.category === "armor" && (
                              <div className="muted" style={{ fontSize: "11px" }}>
                                CA {eq.ac} ({eq.armorType})
                              </div>
                            )}
                            {totalItemWeightLb > 0 && (
                              <div className="muted" style={{ fontSize: "11px" }}>
                                Peso: {R.formatWeight(totalItemWeightLb)}
                                {adjustedValueCp !== null
                                  ? ` · Valor: ${R.formatCpAsCoins(adjustedValueCp)}`
                                  : ""}
                              </div>
                            )}
                            {totalItemWeightLb === 0 && adjustedValueCp !== null && (
                              <div className="muted" style={{ fontSize: "11px" }}>
                                Valor: {R.formatCpAsCoins(adjustedValueCp)}
                              </div>
                            )}
                            {matEff && matEff.effectSummaries.length > 0 && (
                              <div className="muted" style={{ fontSize: "11px" }}>
                                {matEff.effectSummaries.join(" · ")}
                              </div>
                            )}
                            {Boolean(eqOut.description) && (
                              <div style={{ marginTop: "4px" }}>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  data-toggle-inventory-item={invKey}
                                  onClick={() => toggleSetKey(setExpandedInventoryItems, invKey)}
                                >
                                  {expanded ? "Ocultar" : "Detalhes"}
                                </button>
                              </div>
                            )}
                          </td>
                          <td data-label="Qtd">
                            <input
                              type="number"
                              min={1}
                              value={eq.qty || 1}
                              data-eq-qty={idx}
                              aria-label={`Quantidade de ${eqOut.name}`}
                              style={{ width: "58px", padding: "4px 6px" }}
                              onChange={(e) => {
                                const newQty = Math.max(1, parseInt(e.target.value, 10) || 1);
                                let refundMsg: string | null = null;
                                if ((eq.purchasedQty || 0) > newQty && (eq.unitCostCp || 0) > 0) {
                                  const diff = eq.purchasedQty! - newQty;
                                  const refundCp = diff * eq.unitCostCp!;
                                  refundMsg = `Estornado ${R.formatCpAsCoins(refundCp)} (${diff}× ${eqOut.name}).`;
                                }
                                updateActiveChar((prev) => {
                                  const target = prev.equipment[idx];
                                  if (!target) return prev;
                                  let nextCurrency = prev.currency;
                                  let nextPurchased = target.purchasedQty;
                                  if ((target.purchasedQty || 0) > newQty && (target.unitCostCp || 0) > 0) {
                                    const diff = target.purchasedQty! - newQty;
                                    const refundCp = diff * target.unitCostCp!;
                                    nextCurrency = R.addCurrencyCp(prev.currency, refundCp);
                                    nextPurchased = newQty;
                                  }
                                  const nextEq = prev.equipment.map((item, i) =>
                                    i === idx
                                      ? { ...item, qty: newQty, purchasedQty: nextPurchased }
                                      : item
                                  );
                                  return { ...prev, currency: nextCurrency, equipment: nextEq };
                                });
                                if (refundMsg) {
                                  setCatalogAlert("");
                                  showToast(refundMsg);
                                }
                              }}
                            />
                          </td>
                          <td data-label="Equipar">
                            {eq.category === "weapon" ||
                            eq.category === "armor" ||
                            eq.category === "gear" ? (
                              <input
                                type="checkbox"
                                data-eq-equipped={idx}
                                aria-label={`Equipar ${eqOut.name}`}
                                checked={Boolean(eq.equipped)}
                                style={{ width: "auto" }}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  updateActiveChar((prev) => ({
                                    ...prev,
                                    equipment: prev.equipment.map((item, i) =>
                                      i === idx ? { ...item, equipped: checked } : item
                                    ),
                                  }));
                                }}
                              />
                            ) : (
                              <span className="muted">-</span>
                            )}
                          </td>
                          <td data-label="Sintonizar">
                            {eq.attunement ? (
                              <input
                                type="checkbox"
                                data-eq-attuned={idx}
                                aria-label={`Sintonizar ${eqOut.name}`}
                                checked={Boolean(eq.attuned)}
                                style={{ width: "auto" }}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  updateActiveChar((prev) => ({
                                    ...prev,
                                    equipment: prev.equipment.map((item, i) =>
                                      i === idx ? { ...item, attuned: checked } : item
                                    ),
                                  }));
                                }}
                              />
                            ) : (
                              <span className="muted">-</span>
                            )}
                          </td>
                          <td className="stack-card-actions" data-label="Ações">
                            <div className="inventory-row-actions">
                              {hasXyleffMaterials && (
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    isEditingMat ? "btn-primary" : "btn-secondary"
                                  }`}
                                  data-eq-materials={idx}
                                  aria-label={`Materiais de ${eqOut.name}`}
                                  onClick={() =>
                                    setEditingMaterialIdx(isEditingMat ? null : idx)
                                  }
                                >
                                  ⚒
                                </button>
                              )}
                              {eq.custom && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  data-eq-edit={idx}
                                  aria-label={`Editar ${eqOut.name}`}
                                  onClick={() => startEditCustomItem(idx, eq)}
                                >
                                  Editar
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                data-eq-del={idx}
                                aria-label={`Remover ${eqOut.name}`}
                                onClick={() => {
                                  const refundable = Math.min(eq.qty || 1, eq.purchasedQty || 0);
                                  let refundMsg: string | null = null;
                                  if (refundable > 0 && (eq.unitCostCp || 0) > 0) {
                                    const refundCp = refundable * eq.unitCostCp!;
                                    refundMsg = `Removido: ${eqOut.name} (+${R.formatCpAsCoins(refundCp)} estornados).`;
                                  }
                                  updateActiveChar((prev) => {
                                    const target = prev.equipment[idx];
                                    let nextCurrency = prev.currency;
                                    const refCnt = Math.min(
                                      target?.qty || 1,
                                      target?.purchasedQty || 0
                                    );
                                    if (refCnt > 0 && (target?.unitCostCp || 0) > 0) {
                                      nextCurrency = R.addCurrencyCp(
                                        prev.currency,
                                        refCnt * target.unitCostCp!
                                      );
                                    }
                                    return {
                                      ...prev,
                                      currency: nextCurrency,
                                      equipment: prev.equipment.filter((_, i) => i !== idx),
                                    };
                                  });
                                  if (refundMsg) {
                                    setCatalogAlert("");
                                    showToast(refundMsg);
                                  }
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isEditingMat && hasXyleffMaterials && (
                          <tr className="item-buy-row">
                            <td colSpan={5} style={{ paddingTop: "6px", paddingBottom: "8px" }}>
                              <MaterialSelector
                                selectedIds={R.getItemMaterialIds(eq)}
                                availableMaterials={availableMaterials}
                                item={eq}
                                baseCostCp={basePriceCp}
                                sourceFilter={activeChar.sourceFilter}
                                onChange={(nextIds) => {
                                  updateActiveChar((prev) => ({
                                    ...prev,
                                    equipment: prev.equipment.map((item, i) => {
                                      if (i !== idx) return item;
                                      const updated = { ...item };
                                      if (nextIds.length > 0) {
                                        updated.materialIds = nextIds;
                                        updated.materialId = nextIds[0];
                                      } else {
                                        delete updated.materialIds;
                                        delete updated.materialId;
                                      }
                                      return updated;
                                    }),
                                  }));
                                }}
                              />
                            </td>
                          </tr>
                        )}
                        {expanded && Boolean(eqOut.description) && (
                          <tr className="item-desc-row">
                            <td colSpan={5} style={{ paddingTop: "6px", paddingBottom: "10px" }}>
                              <div className="trait-text">{eqOut.description}</div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div
            style={{
              marginTop: "16px",
              paddingTop: "12px",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <div className="field-label" style={{ marginBottom: "8px" }}>
              Moedas
            </div>
            <div className="currency-grid">
              {(["pp", "gp", "ep", "sp", "cp"] as Array<keyof Currency>).map((coin) => (
                <div key={coin}>
                  <label className="field-label">{coin.toUpperCase()}</label>
                  <input
                    type="number"
                    min={0}
                    value={activeChar.currency?.[coin] || 0}
                    data-coin={coin}
                    aria-label={`Moedas ${coin.toUpperCase()}`}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setCatalogAlert("");
                      updateActiveChar((prev) => ({
                        ...prev,
                        currency: { ...prev.currency, [coin]: val },
                      }));
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
