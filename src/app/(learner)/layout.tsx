import { Navbar } from "@/components/shared/Navbar";

export default function LearnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar />
      <main>{children}</main>
    </div>
  );
}
