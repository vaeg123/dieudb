"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

export default function NewSpacePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    initialState: "",
    targetState: "",
    pricingModel: "ONE_TIME" as "FREE" | "ONE_TIME" | "SUBSCRIPTION" | "FREEMIUM",
    price: 0,
    level: "BEGINNER" as "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
    category: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/spaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        price: form.pricingModel === "FREE" ? 0 : form.price * 100, // convertir en centimes
      }),
    });

    if (res.ok) {
      const space = await res.json();
      router.push(`/creator/spaces/${space.id}`);
    }
    setLoading(false);
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      <div className="mb-8">
        <Link href="/creator/dashboard" className="flex items-center gap-2 text-white/40 hover:text-white transition-colors text-sm mb-4">
          <ArrowLeft className="h-4 w-4" />
          Retour au dashboard
        </Link>
        <h1 className="text-3xl font-black">Créer un Knowledge Space</h1>
        <p className="text-white/60 mt-1">Commencez par définir la transformation que vous apportez.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Titre */}
        <div>
          <Label className="text-white/80">Titre de l&apos;espace *</Label>
          <Input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
            className="mt-1 bg-white/5 border-white/20 text-white"
            placeholder="Ex: Lancer sa première offre consulting en 30 jours"
          />
        </div>

        {/* Description */}
        <div>
          <Label className="text-white/80">Description</Label>
          <Textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/30 min-h-24"
            placeholder="Décrivez ce que les participants vont accomplir..."
          />
        </div>

        {/* Transformation */}
        <div className="p-4 rounded-xl border border-violet-800/30 bg-violet-950/20 space-y-4">
          <h3 className="font-bold text-violet-300">La Transformation</h3>
          <div>
            <Label className="text-white/80 text-sm">État initial (où est l&apos;apprenant avant)</Label>
            <Input
              value={form.initialState}
              onChange={(e) => setForm((f) => ({ ...f, initialState: e.target.value }))}
              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/30"
              placeholder="Ex: Consultant sans offre claire, dans le flou"
            />
          </div>
          <div>
            <Label className="text-white/80 text-sm">État cible (où sera-t-il après)</Label>
            <Input
              value={form.targetState}
              onChange={(e) => setForm((f) => ({ ...f, targetState: e.target.value }))}
              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/30"
              placeholder="Ex: Offre packagée, positionnement clair, premier client signé"
            />
          </div>
        </div>

        {/* Niveau & Catégorie */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-white/80">Niveau</Label>
            <Select value={form.level} onValueChange={(v) => setForm((f) => ({ ...f, level: v as typeof form.level }))}>
              <SelectTrigger className="mt-1 bg-white/5 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/20 text-white">
                <SelectItem value="BEGINNER">Débutant</SelectItem>
                <SelectItem value="INTERMEDIATE">Intermédiaire</SelectItem>
                <SelectItem value="ADVANCED">Avancé</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-white/80">Catégorie</Label>
            <Input
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/30"
              placeholder="Ex: Business, Marketing, Design..."
            />
          </div>
        </div>

        {/* Pricing */}
        <div className="space-y-3">
          <Label className="text-white/80">Modèle de tarification</Label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { value: "FREE", label: "Gratuit" },
              { value: "ONE_TIME", label: "Achat unique" },
              { value: "FREEMIUM", label: "Freemium" },
              { value: "SUBSCRIPTION", label: "Abonnement" },
            ].map((model) => (
              <button
                key={model.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, pricingModel: model.value as typeof form.pricingModel }))}
                className={`p-3 rounded-lg border text-sm font-medium transition-all ${
                  form.pricingModel === model.value
                    ? "border-violet-500 bg-violet-950/50 text-violet-300"
                    : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/30"
                }`}
              >
                {model.label}
              </button>
            ))}
          </div>

          {form.pricingModel !== "FREE" && (
            <div>
              <Label className="text-white/80 text-sm">Prix (€)</Label>
              <Input
                type="number"
                min="0"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
                className="mt-1 bg-white/5 border-white/20 text-white w-40"
                placeholder="97"
              />
            </div>
          )}
        </div>

        <Button
          type="submit"
          disabled={loading || !form.title}
          className="w-full bg-violet-600 hover:bg-violet-500"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          Créer l&apos;espace et ajouter des modules
        </Button>
      </form>
    </div>
  );
}
