"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Email ou mot de passe incorrect");
    } else {
      router.push("/explore");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <Link href="/" className="text-3xl font-black">
            DIEU<span className="text-violet-400">.</span>
          </Link>
          <p className="text-white/60 mt-2">Connexion à votre espace</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="email" className="text-white/80">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1 bg-white/5 border-white/20 text-white"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-violet-600 hover:bg-violet-500"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/10" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-black px-2 text-white/40">ou</span>
          </div>
        </div>

        <Button
          onClick={() => signIn("google", { callbackUrl: "/explore" })}
          variant="outline"
          className="w-full border-white/20 text-white hover:bg-white/10"
        >
          Continuer avec Google
        </Button>

        <p className="text-center text-white/40 text-sm mt-6">
          Pas encore de compte ?{" "}
          <Link href="/register" className="text-violet-400 hover:text-violet-300">
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
