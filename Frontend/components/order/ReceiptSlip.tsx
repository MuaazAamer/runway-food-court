import type { OrderLineItem } from "./OrderLine";
import type { PlacedOrder } from "./PlacedOrderCard";

const JAZZ_CASH = "03004736221";
const ACCOUNT_NUMBER = "02030101573231";
const BANK_NAME = "Meezan";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function placedStamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = String(date.getDate()).padStart(2, "0");
  let hours = date.getHours();
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${day}-${MONTHS[date.getMonth()]}-${date.getFullYear()} ${hours}:${minutes}:${seconds} ${suffix}`;
}

function seatLine(order: PlacedOrder) {
  if (order.is_parcel === 1) return "Parcel";
  if (order.table_no == null) return "Table";
  return `Table ${order.table_no}`;
}

function money(value: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  });
}

function linePrice(item: OrderLineItem) {
  if (item.line_total != null) return item.line_total;
  if (item.price != null) return item.price * item.quantity;
  return 0;
}

export default function ReceiptSlip({
  order,
  kind,
  onClose,
}: {
  order: PlacedOrder;
  kind: "view" | "complete";
  onClose: () => void;
}) {
  const priced = kind === "complete";
  const columns = priced ? "1fr 16mm 8mm 16mm" : "1fr 18mm 10mm";
  const due = order.total ?? order.items.reduce((sum, item) => sum + linePrice(item), 0);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        overflowY: "auto",
        background: "rgba(41, 36, 31, 0.45)",
        padding: "32px 16px",
      }}
    >
      <style>{`
        @media print {
          @page { size: 80mm auto; margin: 4mm; }
          body * { visibility: hidden !important; }
          .receipt-print, .receipt-print * { visibility: visible !important; }
          .receipt-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 72mm !important;
            margin: 0 !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
          }
        }
      `}</style>
      <div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginBottom: "12px" }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ cursor: "pointer", border: 0, borderRadius: "999px", background: "#ad2525", color: "#fff8ed", padding: "6px 16px" }}
          >
            Print
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{ cursor: "pointer", border: "1px solid #d8b6a2", borderRadius: "999px", background: "#fff8ed", color: "#29241f", padding: "6px 16px" }}
          >
            Close
          </button>
        </div>
        <article
          className="receipt-print"
          style={{
            width: "85mm",
            background: "white",
            color: "black",
            padding: "16px 12px",
            fontFamily: "Helvetica, Arial, sans-serif",
            boxShadow: "0 18px 40px rgba(0,0,0,0.18)",
          }}
        >
          <p style={{ margin: 0, textAlign: "center", fontSize: "15px", fontWeight: 700 }}>Order {order.order_no}</p>
          <p style={{ margin: "8px 0 0", textAlign: "center", fontSize: "11px" }}>{placedStamp(order.placed_at)}</p>
          <p style={{ margin: "4px 0 0", textAlign: "center", fontSize: "12px", fontWeight: 700 }}>{seatLine(order)}</p>
          <div style={{ borderTop: "1px solid black", margin: "8px 0" }} />
          <div style={{ display: "grid", gridTemplateColumns: columns, fontSize: "11px", fontWeight: 700 }}>
            <span>Item</span>
            <span>Label</span>
            <span style={{ textAlign: "right" }}>Qty</span>
            {priced && <span style={{ textAlign: "right" }}>Price</span>}
          </div>
          <div style={{ borderTop: "1px solid black", margin: "4px 0 0" }} />
          {order.items.map((item, index) => (
            <div
              key={`${item.item_id}-${item.label ?? "none"}-${index}`}
              style={{
                display: "grid",
                gridTemplateColumns: columns,
                fontSize: "11px",
                padding: "4px 0",
                borderBottom: "1px solid #d0d0d0",
              }}
            >
              <span>{item.name}</span>
              <span>{item.label ?? ""}</span>
              <span style={{ textAlign: "right" }}>{item.quantity}</span>
              {priced && <span style={{ textAlign: "right" }}>{money(linePrice(item))}</span>}
            </div>
          ))}
          {priced && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: "8px", fontSize: "12px", fontWeight: 700 }}>
                <span>Amount due</span>
                <span>{money(due)}</span>
              </div>
              <div style={{ borderTop: "1px solid black", margin: "8px 0" }} />
              <p style={{ margin: "0 0 3px", fontSize: "11px" }}>JazzCash: {JAZZ_CASH}</p>
              <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "11px" }}>
                <span>Account number: {ACCOUNT_NUMBER}</span>
                <span>{BANK_NAME}</span>
              </p>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
