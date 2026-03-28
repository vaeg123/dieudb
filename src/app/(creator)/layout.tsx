import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LayoutDashboard, BookOpen, Settings, Compass } from "lucide-react";

export default async function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requireCreator();
  } catch {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/10 p-6 flex flex-col">
        <Link href="/" className="text-xl font-black mb-8 block">
          DIEU<span className="text-violet-400">.</span>
        </Link>

        <nav className="space-y-1 flex-1">
          {[
            { href: "/creator/dashboard", icon: <LayoutDashboard className="h-4 w-4" />, label: "Dashboard" },
            { href: "/creator/spaces", icon: <BookOpen className="h-4 w-4" />, label: "Mes Espaces" },
            { href: "/explore", icon: <Compass className="h-4 w-4" />, label: "Explorer" },
            { href: "/creator/settings", icon: <Settings className="h-4 w-4" />, label: "Paramètres" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-all text-sm"
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-4 border-t border-white/10">
          <p className="text-xs text-white/30">Créateur DIEU</p>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
