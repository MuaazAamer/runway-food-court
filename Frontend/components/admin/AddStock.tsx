import { useEffect, useState } from "react";
import { getJson, postJson } from "../api";

type StockItem = {
  id: number;
  name: string;
  track_stock: number;
  is_active: number;
};

export default function AddStock() {
  const [items, setItems] = useState<StockItem[]>([]);
  const [onHand, setOnHand] = useState<Record<number, number>>({});
  const [used, setUsed] = useState<Record<number, number>>({});
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    Promise.all([getJson<StockItem[]>("/items/"), getJson<{ item_id: number; quantity: number; used: number }[]>("/stock/")])
      .then(([rows, stock]) => {
        if (ignore) return;
        setItems(rows.filter((item) => item.track_stock === 1 && item.is_active === 1));
        setOnHand(Object.fromEntries(stock.map((row) => [row.item_id, row.quantity])));
        setUsed(Object.fromEntries(stock.map((row) => [row.item_id, row.used])));
      })
      .catch(() => {
        if (!ignore) setError("Could not load items");
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function addQuantity(itemId: number) {
    const amount = Number(amounts[itemId] ?? "");
    if (!Number.isInteger(amount) || amount < 1) return;
    setError("");
    try {
      await postJson("/add_stock/", { item_id: itemId, quantity: amount });
      setAmounts((current) => ({ ...current, [itemId]: "" }));
      setOnHand((current) => ({ ...current, [itemId]: (current[itemId] ?? 0) + amount }));
    } catch {
      setError("Could not add stock");
    }
  }

  return (
    <section aria-label="Add inventory" className="mx-auto w-full max-w-2xl">
      <h2 className="menu-item-name inline-block rounded-xl bg-[#ad2525] px-4 py-1.5 text-2xl text-[#fff8ed]">Add stock</h2>
      {error && <p className="mt-3 text-sm text-[#ad2525]">{error}</p>}
      <div className="mt-4 overflow-hidden rounded-[1.4rem] border border-[#d8b6a2] bg-[#f7eee2]">
        <table className="w-full text-sm text-[#29241f]">
          <thead>
            <tr className="border-b border-[#d8b6a2] text-left">
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 text-center font-medium">Current count</th>
              <th className="px-4 py-3 text-center font-medium">Quantity</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const text = amounts[item.id] ?? "";
              const amount = Number(text);
              const ready = text.trim() !== "" && Number.isInteger(amount) && amount >= 1;
              return (
                <tr key={item.id} className="border-b border-[#eadfce] last:border-b-0">
                  <td className="px-4 py-3">{item.name}</td>
                  <td className="px-4 py-3 text-center">{onHand[item.id] ?? 0}</td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      aria-label={`Quantity for ${item.name}`}
                      value={text}
                      onChange={(event) => setAmounts((current) => ({ ...current, [item.id]: event.target.value }))}
                      className="w-24 rounded-full border border-[#d8b6a2] bg-[#fff8ed] px-3 py-1.5 text-center text-sm text-[#29241f] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => void addQuantity(item.id)}
                      className="cursor-pointer rounded-full bg-[#ad2525] px-4 py-1.5 text-sm text-[#fff8ed] transition hover:bg-[#8e1e1e] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Add
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2 className="menu-item-name mt-10 inline-block rounded-xl bg-[#ad2525] px-4 py-1.5 text-2xl text-[#fff8ed]">What's left</h2>
      <div className="mt-4 overflow-hidden rounded-[1.4rem] border border-[#d8b6a2] bg-[#f7eee2]">
        <table className="w-full text-sm text-[#29241f]">
          <thead>
            <tr className="border-b border-[#d8b6a2] text-left">
              <th className="px-4 py-3 font-medium">Item</th>
              <th className="px-4 py-3 text-center font-medium">Used</th>
              <th className="px-4 py-3 text-center font-medium">What's left</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-[#eadfce] last:border-b-0">
                <td className="px-4 py-3">{item.name}</td>
                <td className="px-4 py-3 text-center">{used[item.id] ?? 0}</td>
                <td className="px-4 py-3 text-center">{onHand[item.id] ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
