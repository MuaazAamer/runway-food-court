import { useEffect, useState } from "react";
import OrderBar from "./OrderBar";
import OrderList from "./OrderList";
import type { OrderLineItem } from "./OrderLine";

type OrderSheetProps = {
  orderNo: number | null;
  itemCount: number;
  items: OrderLineItem[];
  tableNo: number | null;
  isParcel: number;
  onPlace: (tableNo: number | null, isParcel: number) => void;
  onSeating: (tableNo: number | null, isParcel: number) => void;
  onDelete: (line: OrderLineItem) => void;
};

export default function OrderSheet({ orderNo, itemCount, items, tableNo, isParcel, onPlace, onSeating, onDelete }: OrderSheetProps) {
  const [open, setOpen] = useState(false);
  const [tableText, setTableText] = useState(tableNo === null ? "" : String(tableNo));
  const [parcel, setParcel] = useState(isParcel === 1);

  useEffect(() => {
    setTableText(tableNo === null ? "" : String(tableNo));
    setParcel(isParcel === 1);
  }, [tableNo, isParcel]);

  const tableNumber = Number(tableText);
  const tableReady = tableText.trim() !== "" && Number.isInteger(tableNumber) && tableNumber >= 1 && tableNumber <= 12;
  const canPlace = parcel || tableReady;

  return (
    <div className="fixed inset-x-0 bottom-0 z-20">
      <div
        className={
          open
            ? "max-h-[70vh] overflow-hidden border-t border-[#d8b6a2] bg-[#f7eee2] transition-all duration-300"
            : "max-h-0 overflow-hidden bg-[#f7eee2] transition-all duration-300"
        }
      >
        <div className="flex items-center justify-between gap-4 px-6 pt-3">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-[#29241f]">
              Table
              <input
                type="number"
                min={1}
                max={12}
                inputMode="numeric"
                aria-label="Table number"
                value={tableText}
                disabled={parcel}
                onChange={(event) => {
                  const value = event.target.value;
                  setTableText(value);
                  setParcel(false);
                  if (value.trim() === "") {
                    onSeating(null, 0);
                    return;
                  }
                  const number = Number(value);
                  if (Number.isInteger(number) && number >= 1 && number <= 12) onSeating(number, 0);
                }}
                className="w-28 rounded-full border border-[#d8b6a2] bg-[#fff8ed] px-3 py-1 text-center text-sm text-[#29241f] outline-none [appearance:textfield] disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-[#29241f]">
              <input
                type="checkbox"
                checked={parcel}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setParcel(checked);
                  if (checked) {
                    setTableText("");
                    onSeating(null, 1);
                    return;
                  }
                  const number = Number(tableText);
                  onSeating(Number.isInteger(number) && number >= 1 && number <= 12 ? number : null, 0);
                }}
                className="h-4 w-4 accent-[#ad2525]"
              />
              Parcel
            </label>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="cursor-pointer rounded-full border border-[#ad2525] px-3 py-1 text-xs text-[#ad2525] transition hover:bg-[#ad2525] hover:text-[#fff8ed]"
          >
            Minimize
          </button>
        </div>
        <OrderList items={items} onDelete={onDelete} />
      </div>
      <OrderBar
        orderNo={orderNo}
        itemCount={itemCount}
        canPlace={canPlace}
        onOpen={() => setOpen(true)}
        onPlace={() => onPlace(parcel ? null : tableNumber, parcel ? 1 : 0)}
      />
    </div>
  );
}
