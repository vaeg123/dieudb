"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get("role") ?? "LEARNER";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: defaultRole,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Erreur lors de la création du compte");
      setLoading(false);
      return;
    }

    await signIn("credentials", {
      email: form.email,
      password: form.password,
      redirect: false,
    });

    router.push(form.role === "CREATOR" ? "/creator/dashboard" : "/explore");
    router.refresh();
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-black">
            DIEU<span className="text-violet-400">.</span>
          </Link>
          <p className="text-white/60 mt-2">Créer votre compte</p>
        </div>

        {/* Toggle Learner / Creator */}
        <div className="flex rounded-lg border border-white/20 p-1 mb-6">
          {["LEARNER", "CREATOR"].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setForm((f) => ({ ...f, role }))}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                form.role === role
                  ? "bg-violet-600 text-white"
                  : "text-white/40 hover:text-white"
              }`}
            >
              {role === "LEARNER" ? "Apprenant" : "Créateur"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name" className="text-white/80">Nom</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/30"
              placeholder="Jean Dupont"
            />
          </div>
          <div>
            <Label htmlFor="email" className="text-white/80">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
              className="mt-1 bg-white/5 border-white/20 text-white placeholder:text-white/30"
              placeholder="vous@example.com"
            />
          </div>
          <div>
            <Label htmlFor="password" className="text-white/80">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              required
              minLength={8}
              className="mt-1 bg-white/5 border-white/20 text-white"
              placeholder="Minimum 8 caractères"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-violet-600 hover:bg-violet-500"
          >
            {loading ? "Création..." : "Créer mon compte"}
          </Button>
        </form>

        <p className="text-center text-white/40 text-sm mt-6">
          Déjà un compte ?{" "}
          <Link href="/login" className="text-violet-400 hover:text-violet-300">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
