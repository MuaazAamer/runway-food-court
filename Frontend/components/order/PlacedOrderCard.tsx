import { useState } from "react";
import { createPortal } from "react-dom";
import type { OrderLineItem } from "./OrderLine";
import ReceiptSlip from "./ReceiptSlip";

export type PlacedOrder = {
  id: number;
  order_no: number;
  table_no: number | null;
  is_parcel: number;
  placed_at: string;
  total?: number;
  items: OrderLineItem[];
};

function placedTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function PlacedOrderCard({
  order,
  onEdit,
  onDelete,
  onComplete,
  ticket = "complete",
  showPrint = true,
}: {
  order: PlacedOrder;
  onEdit?: (orderId: number) => void;
  onDelete?: (orderId: number) => void;
  onComplete?: (orderId: number) => void;
  ticket?: "view" | "complete";
  showPrint?: boolean;
}) {
  const [slipOpen, setSlipOpen] = useState(false);

  function printOrder() {
    setSlipOpen(true);
  }

  return (
    <article className="flex h-80 w-72 shrink-0 flex-col rounded-[1.4rem] border border-[#d8b6a2] bg-[#f7eee2] p-4">
      <div className="text-sm text-[#29241f]">
        <div className="flex items-start justify-between gap-2">
          <p className="menu-item-name text-2xl">Order {order.order_no}</p>
          {onDelete && onEdit && (
            <div className="flex items-center">
              <button
                type="button"
                aria-label="Delete order"
                onClick={() => onDelete(order.id)}
                className="cursor-pointer rounded-full p-1 text-[#ad2525] transition hover:bg-[#ad2525] hover:text-[#fff8ed]"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 7h16" />
                  <path d="M9 7V5h6v2" />
                  <path d="M8 7l1 12h6l1-12" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Edit order"
                onClick={() => onEdit(order.id)}
                className="cursor-pointer rounded-full p-1 text-[#ad2525] transition hover:bg-[#ad2525] hover:text-[#fff8ed]"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                </svg>
              </button>
            </div>
          )}
        </div>
        <p className="mt-1">{placedTime(order.placed_at)}</p>
        <p className="mt-1">{order.is_parcel === 1 ? "Parcel" : `Table ${order.table_no}`}</p>
      </div>
      <ul className="mt-3 flex-1 overflow-y-auto border-t border-[#d8b6a2] pt-2">
        {order.items.map((line, index) => (
          <li key={`${line.item_id}-${line.label ?? "none"}-${index}`} className="flex justify-between gap-2 py-1 text-sm text-[#29241f]">
            <span>{line.name}</span>
            <span>{line.label}</span>
            <span>{line.quantity}</span>
          </li>
        ))}
      </ul>
      {(showPrint || onComplete) && <div className="mt-3 flex gap-2">
        {showPrint && (
          <button
            type="button"
            onClick={printOrder}
            className="flex-1 cursor-pointer rounded-full border border-[#ad2525] px-3 py-1.5 text-xs text-[#ad2525] transition hover:bg-[#ad2525] hover:text-[#fff8ed]"
          >
            Print
          </button>
        )}
        {onComplete && (
          <button
            type="button"
            onClick={() => onComplete(order.id)}
            className="flex-1 cursor-pointer rounded-full border border-[#ad2525] bg-[#ad2525] px-3 py-1.5 text-xs text-[#fff8ed] transition hover:bg-[#8e1e1e]"
          >
            Complete
          </button>
        )}
      </div>}
      {slipOpen && createPortal(
        <ReceiptSlip order={order} kind={ticket} onClose={() => setSlipOpen(false)} />,
        document.body,
      )}
    </article>
  );
}
