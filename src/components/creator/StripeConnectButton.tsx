"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function StripeConnectButton() {
  const [loading, setLoading] = useState(false);

  async function connect() {
    setLoading(true);
    const res = await fetch("/api/stripe/connect", { method: "POST" });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url;
    }
    setLoading(false);
  }

  return (
    <Button onClick={connect} disabled={loading} className="bg-violet-600 hover:bg-violet-500">
      {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
      Connecter Stripe
    </Button>
  );
}
