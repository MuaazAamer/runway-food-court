import { useEffect, useState } from "react";
import { getJson } from "../api";
import ChoiceButton from "./ChoiceButton";

type Period = "day" | "week" | "month";

type CountTotal = {
  order_count: number;
  total: number;
};

type BestDay = {
  date: string;
  total: number;
  order_count: number;
};

type SoldItem = {
  item_id: number;
  name: string;
  quantity: number;
  total: number;
};

type Analysis = {
  sales: CountTotal;
  best_day: BestDay | null;
  parcel: CountTotal;
  table: CountTotal;
  items: SoldItem[];
};

const periods: { id: Period; label: string }[] = [
  { id: "day", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function money(value: number) {
  return value.toLocaleString("en-US");
}

function dayLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return `${String(day).padStart(2, "0")}-${MONTHS[month - 1]}-${year}`;
}

function Summary({ title, total, orderCount, detail }: { title: string; total: number; orderCount: number; detail?: string }) {
  return (
    <article className="rounded-[1.4rem] border border-[#d8b6a2] bg-[#f7eee2] px-4 py-4 text-[#29241f]">
      <h3 className="text-sm font-medium">{title}</h3>
      {detail && <p className="mt-2 text-sm">{detail}</p>}
      <p className="mt-2 text-2xl">{money(total)}</p>
      <p className="mt-1 text-sm">{orderCount === 1 ? "1 order" : `${orderCount} orders`}</p>
    </article>
  );
}

export default function AdminAnalysis() {
  const [period, setPeriod] = useState<Period>("day");
  const [report, setReport] = useState<Analysis | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getJson<Analysis>(`/analysis/?period=${period}`)
      .then((next) => {
        if (!ignore) {
          setReport(next);
          setError("");
        }
      })
      .catch(() => {
        if (!ignore) setError("Could not load analysis");
      });
    return () => {
      ignore = true;
    };
  }, [period]);

  return (
    <section aria-label="Analysis" className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-nowrap items-center justify-center gap-3">
        {periods.map((item) => (
          <ChoiceButton key={item.id} selected={period === item.id} onClick={() => setPeriod(item.id)}>
            {item.label}
          </ChoiceButton>
        ))}
      </div>
      {error && <p className="text-center text-sm text-[#ad2525]">{error}</p>}
      {report && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Summary title="Sales" total={report.sales.total} orderCount={report.sales.order_count} />
            <Summary
              title="Best day"
              total={report.best_day?.total ?? 0}
              orderCount={report.best_day?.order_count ?? 0}
              detail={report.best_day ? dayLabel(report.best_day.date) : "No sales"}
            />
            <Summary title="Parcel" total={report.parcel.total} orderCount={report.parcel.order_count} />
            <Summary title="Table" total={report.table.total} orderCount={report.table.order_count} />
          </div>
          <div className="overflow-hidden rounded-[1.4rem] border border-[#d8b6a2] bg-[#f7eee2]">
            <table className="w-full text-sm text-[#29241f]">
              <thead>
                <tr className="border-b border-[#d8b6a2] text-left">
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 text-center font-medium">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {report.items.length === 0 && (
                  <tr>
                    <td className="px-4 py-3" colSpan={2}>No items sold</td>
                  </tr>
                )}
                {report.items.map((item) => (
                  <tr key={item.item_id} className="border-b border-[#eadfce] last:border-b-0">
                    <td className="px-4 py-3">{item.name}</td>
                    <td className="px-4 py-3 text-center">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
