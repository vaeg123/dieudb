"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Save, Info } from "lucide-react";
import type { ConditionGroup, Condition } from "@/lib/logic-engine";
import type { Module } from "@/generated/prisma/client";

interface Props {
  moduleId: string;
  modules: Module[];
  currentConditions: unknown;
  onSave: (conditions: ConditionGroup | null) => void;
}

const conditionTypeLabels = {
  MODULE_COMPLETED: "Module complété",
  QUIZ_PASSED: "Quiz réussi (score ≥)",
  TIME_DELAY: "Délai après module",
  SUBMISSION_APPROVED: "Livrable approuvé",
} as const;

type ConditionType = keyof typeof conditionTypeLabels;

interface ConditionFormItem {
  id: string;
  type: ConditionType;
  moduleId?: string;
  minScore?: number;
  hours?: number;
  afterModuleId?: string;
}

function toFormItems(group: ConditionGroup | null): ConditionFormItem[] {
  if (!group) return [];
  return group.conditions
    .filter((c): c is Condition => !("operator" in c))
    .map((c, i) => {
      const base = { id: `${i}`, type: c.type as ConditionType };
      switch (c.type) {
        case "MODULE_COMPLETED":
          return { ...base, moduleId: c.moduleId };
        case "QUIZ_PASSED":
          return { ...base, moduleId: c.moduleId, minScore: c.minScore };
        case "TIME_DELAY":
          return { ...base, afterModuleId: c.afterModuleId, hours: c.hours };
        case "SUBMISSION_APPROVED":
          return { ...base, moduleId: c.moduleId };
        default:
          return base;
      }
    });
}

function toConditionGroup(
  items: ConditionFormItem[],
  operator: "AND" | "OR"
): ConditionGroup {
  return {
    operator,
    conditions: items
      .filter((item) => {
        if (item.type === "TIME_DELAY") return !!item.afterModuleId && !!item.hours;
        return !!item.moduleId;
      })
      .map((item): Condition => {
        switch (item.type) {
          case "MODULE_COMPLETED":
            return { type: "MODULE_COMPLETED", moduleId: item.moduleId! };
          case "QUIZ_PASSED":
            return { type: "QUIZ_PASSED", moduleId: item.moduleId!, minScore: item.minScore ?? 80 };
          case "TIME_DELAY":
            return { type: "TIME_DELAY", afterModuleId: item.afterModuleId!, hours: item.hours ?? 24 };
          case "SUBMISSION_APPROVED":
            return { type: "SUBMISSION_APPROVED", moduleId: item.moduleId! };
        }
      }),
  };
}

export function LogicEditor({ moduleId, modules, currentConditions, onSave }: Props) {
  const initialGroup = currentConditions as ConditionGroup | null;
  const [operator, setOperator] = useState<"AND" | "OR">(initialGroup?.operator ?? "AND");
  const [conditions, setConditions] = useState<ConditionFormItem[]>(() =>
    toFormItems(initialGroup)
  );
  const [enabled, setEnabled] = useState(!!currentConditions);
  const [saved, setSaved] = useState(false);

  // Filter out current module from options
  const availableModules = modules.filter((m) => m.id !== moduleId);

  function addCondition() {
    setConditions((prev) => [
      ...prev,
      { id: Date.now().toString(), type: "MODULE_COMPLETED" },
    ]);
  }

  function removeCondition(id: string) {
    setConditions((prev) => prev.filter((c) => c.id !== id));
  }

  function updateCondition(id: string, updates: Partial<ConditionFormItem>) {
    setConditions((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  }

  function save() {
    if (!enabled) {
      onSave(null);
    } else {
      const group = toConditionGroup(conditions, operator);
      onSave(group.conditions.length > 0 ? group : null);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (availableModules.length === 0) {
    return (
      <div className="flex items-center gap-2 text-xs text-white/30">
        <Info className="h-3 w-3" />
        Ajoutez d&apos;autres modules pour configurer les conditions de déblocage
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Enable toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setEnabled(!enabled)}
          className={`relative w-10 h-5 rounded-full transition-colors ${enabled ? "bg-violet-600" : "bg-white/20"}`}
        >
          <div
            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${enabled ? "left-5" : "left-0.5"}`}
          />
        </button>
        <span className="text-sm text-white/60">
          {enabled ? "Conditions activées" : "Pas de conditions — toujours disponible"}
        </span>
      </div>

      {enabled && (
        <>
          {/* Operator */}
          {conditions.length > 1 && (
            <div className="flex items-center gap-3">
              <span className="text-xs text-white/40">Opérateur :</span>
              <div className="flex border border-white/10 rounded-lg overflow-hidden">
                {(["AND", "OR"] as const).map((op) => (
                  <button
                    key={op}
                    onClick={() => setOperator(op)}
                    className={`px-3 py-1 text-xs transition-colors ${
                      operator === op
                        ? "bg-violet-600 text-white"
                        : "text-white/40 hover:text-white"
                    }`}
                  >
                    {op === "AND" ? "TOUTES" : "L'UNE"}
                  </button>
                ))}
              </div>
              <span className="text-xs text-white/30">des conditions doivent être remplies</span>
            </div>
          )}

          {/* Conditions */}
          <div className="space-y-2">
            {conditions.map((cond) => (
              <div key={cond.id} className="flex items-center gap-2 p-3 rounded-lg bg-white/5 border border-white/10">
                {/* Type selector */}
                <Select
                  value={cond.type}
                  onValueChange={(v) =>
                    updateCondition(cond.id, { type: v as ConditionType, moduleId: undefined })
                  }
                >
                  <SelectTrigger className="w-44 h-8 text-xs bg-white/5 border-white/20 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/20 text-white text-xs">
                    {Object.entries(conditionTypeLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Module selector */}
                {(cond.type === "MODULE_COMPLETED" || cond.type === "QUIZ_PASSED" || cond.type === "SUBMISSION_APPROVED") && (
                  <Select
                    value={cond.moduleId || ""}
                    onValueChange={(v: string | null) => { if (v) updateCondition(cond.id, { moduleId: v }); }}
                  >
                    <SelectTrigger className="flex-1 h-8 text-xs bg-white/5 border-white/20 text-white">
                      <SelectValue placeholder="Sélectionner un module..." />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-white/20 text-white text-xs">
                      {availableModules.map((m) => (
                        <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {cond.type === "QUIZ_PASSED" && (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-white/40">≥</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={cond.minScore ?? 80}
                      onChange={(e) => updateCondition(cond.id, { minScore: Number(e.target.value) })}
                      className="w-16 h-8 text-xs bg-white/5 border-white/20 text-white"
                    />
                    <span className="text-xs text-white/40">%</span>
                  </div>
                )}

                {cond.type === "TIME_DELAY" && (
                  <>
                    <Input
                      type="number"
                      min={1}
                      value={cond.hours ?? 24}
                      onChange={(e) => updateCondition(cond.id, { hours: Number(e.target.value) })}
                      className="w-16 h-8 text-xs bg-white/5 border-white/20 text-white"
                    />
                    <span className="text-xs text-white/40">h après</span>
                    <Select
                      value={cond.afterModuleId || ""}
                      onValueChange={(v: string | null) => { if (v) updateCondition(cond.id, { afterModuleId: v }); }}
                    >
                      <SelectTrigger className="flex-1 h-8 text-xs bg-white/5 border-white/20 text-white">
                        <SelectValue placeholder="Module de référence..." />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-white/20 text-white text-xs">
                        {availableModules.map((m) => (
                          <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                )}

                <button
                  onClick={() => removeCondition(cond.id)}
                  className="p-1 text-white/20 hover:text-red-400 transition-colors shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={addCondition}
            className="flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter une condition
          </button>
        </>
      )}

      <Button
        onClick={save}
        size="sm"
        className={`${saved ? "bg-green-600" : "bg-violet-600 hover:bg-violet-500"} transition-colors`}
      >
        <Save className="h-3.5 w-3.5 mr-1.5" />
        {saved ? "Sauvegardé !" : "Sauvegarder les conditions"}
      </Button>
    </div>
  );
}
