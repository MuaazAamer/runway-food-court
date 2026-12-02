import { useEffect, useState } from "react";
import { getJson } from "../api";
import PlacedOrderCard from "../order/PlacedOrderCard";
import { useOrders } from "../order/useOrders";
import ChoiceButton from "./ChoiceButton";

type Range = "week" | "today" | "month" | "custom";

type ServiceWindow = {
  from: string;
  to: string;
  start: string;
  end: string;
};

const filters: { id: Exclude<Range, "custom">; label: string; period: string }[] = [
  { id: "today", label: "Today", period: "today" },
  { id: "week", label: "This week", period: "week" },
  { id: "month", label: "Last month", period: "last_month" },
];

export default function AdminOrders() {
  const { orders, error } = useOrders("/completed_orders/");
  const [range, setRange] = useState<Range>("week");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [window, setWindow] = useState<Pick<ServiceWindow, "start" | "end"> | null>(null);
  const [dateError, setDateError] = useState("");

  useEffect(() => {
    if (range === "custom") return;
    const period = filters.find((filter) => filter.id === range)?.period;
    if (!period) return;
    let ignore = false;
    getJson<ServiceWindow>(`/service_window/?period=${period}`)
      .then((next) => {
        if (ignore) return;
        setDateError("");
        setFrom(next.from);
        setTo(next.to);
        setWindow({ start: next.start, end: next.end });
      })
      .catch(() => {
        if (!ignore) setDateError("Could not load dates");
      });
    return () => {
      ignore = true;
    };
  }, [range]);

  useEffect(() => {
    if (range !== "custom") return;
    if (!from || !to) {
      setWindow(null);
      return;
    }
    let ignore = false;
    getJson<ServiceWindow>(`/service_window/?from=${from}&to=${to}`)
      .then((next) => {
        if (ignore) return;
        setDateError("");
        setWindow({ start: next.start, end: next.end });
      })
      .catch(() => {
        if (!ignore) setDateError("Could not load dates");
      });
    return () => {
      ignore = true;
    };
  }, [range, from, to]);

  function pickFrom(value: string) {
    setFrom(value);
    setRange("custom");
  }

  function pickTo(value: string) {
    setTo(value);
    setRange("custom");
  }

  const shown = window
    ? orders.filter((order) => {
        const placed = new Date(order.placed_at);
        return placed >= new Date(window.start) && placed <= new Date(window.end);
      })
    : [];

  return (
    <section aria-label="Order" className="mx-auto flex w-full flex-col items-center gap-6">
      <div className="flex flex-nowrap items-center justify-center gap-3">
        {filters.map((filter) => (
          <ChoiceButton key={filter.id} selected={range === filter.id} onClick={() => setRange(filter.id)}>
            {filter.label}
          </ChoiceButton>
        ))}
        <div className="flex shrink-0 items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-[#29241f]">
            From
            <input
              type="date"
              value={from}
              onChange={(event) => pickFrom(event.target.value)}
              className="w-36 rounded-full border border-[#d8b6a2] bg-[#fff8ed] px-3 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-[#29241f]">
            To
            <input
              type="date"
              value={to}
              onChange={(event) => pickTo(event.target.value)}
              className="w-36 rounded-full border border-[#d8b6a2] bg-[#fff8ed] px-3 py-1.5"
            />
          </label>
        </div>
      </div>
      {(error || dateError) && <p className="text-[#ad2525]">{error || dateError}</p>}
      {!error && !dateError && range === "custom" && !window && <p className="text-[#29241f]">Choose a start and end date.</p>}
      {!error && !dateError && window && shown.length === 0 && <p className="text-[#29241f]">No orders in this period.</p>}
      <div className="flex w-full flex-wrap justify-center gap-4">
        {shown.map((order) => (
          <PlacedOrderCard key={order.id} order={order} showPrint={false} />
        ))}
      </div>
    </section>
  );
}
