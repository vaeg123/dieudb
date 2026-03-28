import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Zap, Target, BarChart3, Lock, CheckCircle, Star } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Nav */}
      <nav className="border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="text-2xl font-black tracking-tight">
            DIEU<span className="text-violet-400">.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/explore" className="text-sm text-white/60 hover:text-white transition-colors">
              Explorer
            </Link>
            <Link href="/login">
              <Button variant="outline" size="sm" className="border-white/20 text-white hover:bg-white/10">
                Connexion
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="bg-violet-600 hover:bg-violet-500">
                Commencer
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-32 text-center">
        <Badge className="mb-6 bg-violet-950 text-violet-300 border-violet-800">
          Nouvelle catégorie de produit
        </Badge>
        <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-6 leading-none">
          Tu n&apos;achètes pas<br />
          <span className="text-violet-400">du contenu.</span><br />
          Tu entres dans un<br />
          <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">
            système.
          </span>
        </h1>
        <p className="text-xl text-white/60 max-w-2xl mx-auto mb-10">
          DIEU est une plateforme où les créateurs conçoivent des{" "}
          <strong className="text-white">Knowledge Spaces</strong> — des environnements
          de transformation structurés qui produisent des résultats réels, pas juste du contenu passif.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/explore">
            <Button size="lg" className="bg-violet-600 hover:bg-violet-500 text-lg px-8">
              Explorer les espaces <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
          <Link href="/register?role=CREATOR">
            <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10 text-lg px-8">
              Créer un espace
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="mt-20 grid grid-cols-3 gap-8 max-w-lg mx-auto">
          {[
            { value: "5%", label: "Taux de complétion Udemy" },
            { value: "vs", label: "" },
            { value: ">60%", label: "Objectif DIEU" },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className={`text-4xl font-black ${i === 2 ? "text-violet-400" : i === 0 ? "text-white/40" : "text-white/20"}`}>
                {stat.value}
              </div>
              <div className="text-xs text-white/40 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Concept */}
      <section className="border-y border-white/10 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black mb-4">Ce qu&apos;est un Knowledge Space</h2>
            <p className="text-white/60">Pas un cours. Un système complet de transformation.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: <Target className="h-6 w-6 text-violet-400" />,
                title: "Objectif défini",
                desc: "Chaque espace a un état initial et un état cible explicites. Tu sais exactement où tu vas.",
              },
              {
                icon: <Lock className="h-6 w-6 text-violet-400" />,
                title: "Logic Engine",
                desc: "Les modules se débloquent selon des conditions réelles : quiz validé, livrable soumis, délai d'intégration.",
              },
              {
                icon: <Zap className="h-6 w-6 text-violet-400" />,
                title: "Progression adaptative",
                desc: "Le parcours s'adapte à ton profil. Deux utilisateurs peuvent traverser le même espace différemment.",
              },
              {
                icon: <BarChart3 className="h-6 w-6 text-violet-400" />,
                title: "Données de transformation",
                desc: "Tu vois exactement où tu en es, combien de temps tu as progressé, et ce qui te reste.",
              },
              {
                icon: <CheckCircle className="h-6 w-6 text-violet-400" />,
                title: "Résultat garanti",
                desc: "Si le système est bien conçu, la transformation est inévitable. Pas une promesse — une architecture.",
              },
              {
                icon: <Star className="h-6 w-6 text-violet-400" />,
                title: "Qualité certifiée",
                desc: "Chaque espace est reviewé avant publication. La médiocrité n'a pas sa place ici.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
              >
                <div className="mb-3">{item.icon}</div>
                <h3 className="font-bold text-lg mb-2">{item.title}</h3>
                <p className="text-white/60 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Créateur */}
      <section className="max-w-7xl mx-auto px-6 py-32 text-center">
        <Badge className="mb-6 bg-violet-950 text-violet-300 border-violet-800">
          50 créateurs fondateurs — places limitées
        </Badge>
        <h2 className="text-5xl font-black mb-6">
          Vous êtes expert.<br />
          <span className="text-violet-400">Devenez architecte.</span>
        </h2>
        <p className="text-white/60 max-w-xl mx-auto mb-10">
          Arrêtez de vendre des cours. Créez des systèmes qui transforment vraiment vos clients,
          avec des données pour prouver que ça fonctionne.
        </p>
        <Link href="/register?role=CREATOR">
          <Button size="lg" className="bg-violet-600 hover:bg-violet-500 text-lg px-10">
            Devenir créateur fondateur <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-white/40 text-sm">
          <div className="font-black text-white">DIEU<span className="text-violet-400">.</span></div>
          <div>Digital Intelligence for Evolving Users</div>
        </div>
      </footer>
    </div>
  );
}
