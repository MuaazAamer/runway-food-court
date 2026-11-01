import OrderLine, { type OrderLineItem } from "./OrderLine";

export default function OrderList({ items, onDelete }: { items: OrderLineItem[]; onDelete: (line: OrderLineItem) => void }) {
  return (
    <ul className="max-h-[50vh] overflow-y-auto">
      <li className="grid grid-cols-[1.4fr_0.8fr_0.4fr_auto] gap-3 px-6 pt-4 pb-2 text-xs tracking-wide text-[#8e1e1e] uppercase">
        <span>Item</span>
        <span>Label</span>
        <span className="text-right">Quantity</span>
        <span className="w-7" />
      </li>
      {items.map((line, index) => (
        <OrderLine key={`${line.item_id}-${line.label ?? "none"}-${index}`} line={line} onDelete={onDelete} />
      ))}
    </ul>
  );
}
