export type OrderLineItem = {
  item_id: number;
  name: string;
  label: string | null;
  quantity: number;
  price?: number;
  line_total?: number;
};

export default function OrderLine({ line, onDelete }: { line: OrderLineItem; onDelete: (line: OrderLineItem) => void }) {
  return (
    <li className="grid grid-cols-[1.4fr_0.8fr_0.4fr_auto] items-center gap-3 border-b border-[#d8b6a2] px-6 py-3">
      <span className="menu-item-name text-lg text-[#29241f]">{line.name}</span>
      <span className="text-sm text-[#29241f]">{line.label}</span>
      <span className="text-right text-sm text-[#29241f]">{line.quantity}</span>
      <button
        type="button"
        aria-label={`Delete ${line.name}`}
        onClick={() => onDelete(line)}
        className="cursor-pointer rounded-full p-1 text-[#ad2525] transition hover:bg-[#ad2525] hover:text-[#fff8ed]"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 7h16" />
          <path d="M9 7V5h6v2" />
          <path d="M8 7l1 12h6l1-12" />
        </svg>
      </button>
    </li>
  );
}
