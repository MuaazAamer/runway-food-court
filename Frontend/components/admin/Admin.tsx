import { useState } from "react";
import AddStock from "./AddStock";
import AdminAnalysis from "./AdminAnalysis";
import AdminNav, { type AdminPage } from "./AdminNav";
import AdminOrders from "./AdminOrders";

export default function Admin({ onLogout }: { onLogout: () => void }) {
  const [page, setPage] = useState<AdminPage>("order");

  return (
    <main className="relative min-h-screen bg-[#eadfce]">
      <div className="dot-pattern pointer-events-none absolute inset-0 z-0 opacity-35" />
      <header className="relative z-10 w-full px-5 pt-8">
        <AdminNav page={page} onChange={setPage} onLogout={onLogout} />
      </header>
      <div className="relative z-10 px-6 py-10">
        {page === "order" ? (
          <AdminOrders />
        ) : page === "inventory" ? (
          <AddStock />
        ) : (
          <AdminAnalysis />
        )}
      </div>
    </main>
  );
}
