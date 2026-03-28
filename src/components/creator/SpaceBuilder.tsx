"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Plus,
  Settings,
  BarChart3,
  Loader2,
  GripVertical,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { LogicEditor } from "./LogicEditor";
import type { Space, Module, ContentNode, Quiz, QuizQuestion } from "@/generated/prisma/client";

type ModuleWithData = Module & {
  nodes: ContentNode[];
  quiz: (Quiz & { questions: QuizQuestion[] }) | null;
  _count: { progress: number };
};

type SpaceWithModules = Space & { modules: ModuleWithData[] };

interface Props {
  space: SpaceWithModules;
}

const moduleTypeOptions = [
  { value: "LEARNING", label: "Apprentissage" },
  { value: "REFLECTION", label: "Réflexion" },
  { value: "ACTION", label: "Action" },
  { value: "QUIZ", label: "Quiz" },
  { value: "PRODUCTION", label: "Livrable" },
  { value: "DECISION", label: "Décision" },
  { value: "COACHING", label: "Coaching" },
] as const;

const moduleTypeColors: Record<string, string> = {
  LEARNING: "bg-blue-950 text-blue-300 border-blue-800",
  REFLECTION: "bg-purple-950 text-purple-300 border-purple-800",
  ACTION: "bg-orange-950 text-orange-300 border-orange-800",
  QUIZ: "bg-yellow-950 text-yellow-300 border-yellow-800",
  PRODUCTION: "bg-green-950 text-green-300 border-green-800",
  DECISION: "bg-pink-950 text-pink-300 border-pink-800",
  COACHING: "bg-violet-950 text-violet-300 border-violet-800",
};

const statusColors: Record<string, string> = {
  DRAFT: "bg-white/10 text-white/50 border-white/10",
  SUBMITTED: "bg-yellow-950 text-yellow-300 border-yellow-800",
  PUBLISHED: "bg-green-950 text-green-300 border-green-800",
  ARCHIVED: "bg-red-950 text-red-300 border-red-800",
};

const statusLabels: Record<string, string> = {
  DRAFT: "Brouillon",
  SUBMITTED: "En review",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
};

export function SpaceBuilder({ space: initialSpace }: Props) {
  const router = useRouter();
  const [space, setSpace] = useState(initialSpace);
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [addingModule, setAddingModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [newModuleType, setNewModuleType] = useState<string>("LEARNING");
  const [saving, setSaving] = useState(false);

  async function publishSpace() {
    setSaving(true);
    const res = await fetch(`/api/spaces/${space.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "SUBMITTED" }),
    });
    if (res.ok) {
      const updated = await res.json();
      setSpace((s) => ({ ...s, status: updated.status }));
    }
    setSaving(false);
  }

  async function addModule() {
    if (!newModuleTitle.trim()) return;
    setAddingModule(false);

    const res = await fetch(`/api/spaces/${space.id}/modules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newModuleTitle, type: newModuleType }),
    });

    if (res.ok) {
      const module = await res.json();
      setSpace((s) => ({
        ...s,
        modules: [...s.modules, { ...module, nodes: [], quiz: null, _count: { progress: 0 } }],
      }));
      setNewModuleTitle("");
      setNewModuleType("LEARNING");
      setExpandedModule(module.id);
    }
  }

  async function deleteModule(moduleId: string) {
    await fetch(`/api/spaces/${space.id}/modules/${moduleId}`, {
      method: "DELETE",
    });
    setSpace((s) => ({
      ...s,
      modules: s.modules.filter((m) => m.id !== moduleId),
    }));
  }

  async function updateModuleConditions(moduleId: string, conditions: unknown) {
    await fetch(`/api/spaces/${space.id}/modules/${moduleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unlockConditions: conditions }),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const jsonConditions = conditions as any;
    setSpace((s) => ({
      ...s,
      modules: s.modules.map((m) =>
        m.id === moduleId ? { ...m, unlockConditions: jsonConditions } : m
      ),
    }));
  }

  async function addTextNode(moduleId: string, text: string) {
    const res = await fetch(`/api/spaces/${space.id}/modules/${moduleId}/nodes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "TEXT", content: { text } }),
    });
    if (res.ok) {
      const node = await res.json();
      setSpace((s) => ({
        ...s,
        modules: s.modules.map((m) =>
          m.id === moduleId ? { ...m, nodes: [...m.nodes, node] } : m
        ),
      }));
    }
  }

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <Link href="/creator/dashboard" className="flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm mb-4">
          <ArrowLeft className="h-4 w-4" />
          Dashboard
        </Link>

        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-black">{space.title}</h1>
              <Badge className={statusColors[space.status]}>
                {statusLabels[space.status]}
              </Badge>
            </div>
            <p className="text-white/40 text-sm">
              {space.modules.length} module(s)
            </p>
          </div>

          <div className="flex items-center gap-2">
            {space.status === "DRAFT" && (
              <Button
                onClick={publishSpace}
                disabled={saving || space.modules.length === 0}
                className="bg-violet-600 hover:bg-violet-500"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Soumettre pour review
              </Button>
            )}
            <Link href={`/creator/spaces/${space.id}/analytics`}>
              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                <BarChart3 className="h-4 w-4 mr-2" />
                Analytics
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Tabs defaultValue="modules">
        <TabsList className="bg-white/5 border border-white/10 mb-6">
          <TabsTrigger value="modules" className="data-[state=active]:bg-violet-600">
            Modules
          </TabsTrigger>
          <TabsTrigger value="settings" className="data-[state=active]:bg-violet-600">
            <Settings className="h-4 w-4 mr-2" />
            Paramètres
          </TabsTrigger>
        </TabsList>

        <TabsContent value="modules">
          <div className="space-y-3">
            {space.modules.map((module, i) => (
              <div
                key={module.id}
                className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden"
              >
                {/* Module header */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-white/[0.02]"
                  onClick={() =>
                    setExpandedModule(expandedModule === module.id ? null : module.id)
                  }
                >
                  <GripVertical className="h-4 w-4 text-white/20 shrink-0" />
                  <span className="text-xs text-white/30 w-5 font-mono shrink-0">{i + 1}</span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{module.title}</span>
                      <Badge className={`text-xs ${moduleTypeColors[module.type]}`}>
                        {moduleTypeOptions.find((o) => o.value === module.type)?.label}
                      </Badge>
                      {module._count.progress > 0 && (
                        <span className="text-xs text-white/30">
                          {module._count.progress} progression(s)
                        </span>
                      )}
                    </div>
                    {module.unlockConditions && (
                      <p className="text-xs text-violet-400 mt-0.5">Conditions de déblocage configurées</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("Supprimer ce module ?")) deleteModule(module.id);
                      }}
                      className="p-1.5 rounded text-white/20 hover:text-red-400 hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    {expandedModule === module.id ? (
                      <ChevronDown className="h-4 w-4 text-white/40" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-white/40" />
                    )}
                  </div>
                </div>

                {/* Module expanded */}
                {expandedModule === module.id && (
                  <div className="border-t border-white/10 p-4 space-y-4">
                    {/* Content nodes */}
                    <div>
                      <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Contenu</p>
                      {module.nodes.length === 0 ? (
                        <p className="text-sm text-white/30 mb-3">Aucun contenu ajouté</p>
                      ) : (
                        <div className="space-y-2 mb-3">
                          {module.nodes.map((node) => (
                            <div key={node.id} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 text-sm">
                              <span className="text-white/40 text-xs uppercase">{node.type}</span>
                              <span className="text-white/70 truncate">
                                {node.title ?? (node.content as Record<string, string>).text?.slice(0, 50) ?? "Sans titre"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <AddContentNode
                        onAdd={(text) => addTextNode(module.id, text)}
                      />
                    </div>

                    {/* Logic Engine */}
                    <div className="border-t border-white/10 pt-4">
                      <p className="text-xs text-white/40 uppercase tracking-wider mb-3">
                        Conditions de déblocage
                      </p>
                      <LogicEditor
                        moduleId={module.id}
                        modules={space.modules}
                        currentConditions={module.unlockConditions}
                        onSave={(conditions) =>
                          updateModuleConditions(module.id, conditions)
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Add module */}
            {addingModule ? (
              <div className="p-4 rounded-xl border border-violet-500/30 bg-violet-950/20 space-y-3">
                <Input
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  placeholder="Titre du module..."
                  className="bg-white/5 border-white/20 text-white"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && addModule()}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  {moduleTypeOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setNewModuleType(opt.value)}
                      className={`px-3 py-1 rounded-full text-xs border transition-all ${
                        newModuleType === opt.value
                          ? moduleTypeColors[opt.value]
                          : "border-white/10 text-white/40 hover:border-white/30"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button onClick={addModule} disabled={!newModuleTitle.trim()} size="sm" className="bg-violet-600 hover:bg-violet-500">
                    Ajouter
                  </Button>
                  <Button
                    onClick={() => setAddingModule(false)}
                    size="sm"
                    variant="outline"
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAddingModule(true)}
                className="w-full p-4 rounded-xl border border-dashed border-white/20 text-white/40 hover:border-violet-500/40 hover:text-violet-400 transition-all flex items-center justify-center gap-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                Ajouter un module
              </button>
            )}
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <SpaceSettings space={space} onUpdate={(updated) => setSpace((s) => ({ ...s, ...updated }))} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AddContentNode({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
      >
        <Plus className="h-3 w-3" />
        Ajouter du texte
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Contenu textuel du module..."
        className="w-full min-h-20 px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-white placeholder:text-white/30 text-sm resize-none focus:outline-none focus:border-violet-500"
        autoFocus
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          onClick={() => { onAdd(text); setText(""); setOpen(false); }}
          disabled={!text.trim()}
          className="bg-violet-600 hover:bg-violet-500"
        >
          Ajouter
        </Button>
        <Button size="sm" variant="outline" onClick={() => setOpen(false)} className="border-white/20 text-white hover:bg-white/10">
          Annuler
        </Button>
      </div>
    </div>
  );
}

function SpaceSettings({
  space,
  onUpdate,
}: {
  space: Space;
  onUpdate: (data: Partial<Space>) => void;
}) {
  const [form, setForm] = useState({
    title: space.title,
    description: space.description ?? "",
    initialState: space.initialState ?? "",
    targetState: space.targetState ?? "",
    category: space.category ?? "",
    durationEstimate: space.durationEstimate ?? 0,
  });
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const res = await fetch(`/api/spaces/${space.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const updated = await res.json();
      onUpdate(updated);
    }
    setSaving(false);
  }

  return (
    <div className="space-y-4 max-w-lg">
      <div>
        <label className="text-sm text-white/60 block mb-1">Titre</label>
        <Input
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          className="bg-white/5 border-white/20 text-white"
        />
      </div>
      <div>
        <label className="text-sm text-white/60 block mb-1">Description</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          className="w-full min-h-20 px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-white text-sm resize-none focus:outline-none focus:border-violet-500"
        />
      </div>
      <div>
        <label className="text-sm text-white/60 block mb-1">État initial</label>
        <Input
          value={form.initialState}
          onChange={(e) => setForm((f) => ({ ...f, initialState: e.target.value }))}
          className="bg-white/5 border-white/20 text-white"
        />
      </div>
      <div>
        <label className="text-sm text-white/60 block mb-1">État cible</label>
        <Input
          value={form.targetState}
          onChange={(e) => setForm((f) => ({ ...f, targetState: e.target.value }))}
          className="bg-white/5 border-white/20 text-white"
        />
      </div>
      <div>
        <label className="text-sm text-white/60 block mb-1">Durée estimée (heures)</label>
        <Input
          type="number"
          value={form.durationEstimate}
          onChange={(e) => setForm((f) => ({ ...f, durationEstimate: Number(e.target.value) }))}
          className="bg-white/5 border-white/20 text-white w-32"
        />
      </div>
      <Button onClick={save} disabled={saving} className="bg-violet-600 hover:bg-violet-500">
        {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
        Sauvegarder
      </Button>
    </div>
  );
}
