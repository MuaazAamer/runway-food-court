type OrderBarProps = {
  orderNo: number | null;
  itemCount: number;
  canPlace: boolean;
  onOpen: () => void;
  onPlace: () => void;
};

export default function OrderBar({ orderNo, itemCount, canPlace, onOpen, onPlace }: OrderBarProps) {
  return (
    <div className="flex w-full items-center justify-between gap-3 bg-[#c45c5c] px-6 py-3 text-white">
      <button type="button" onClick={onOpen} className="flex flex-1 cursor-pointer items-center justify-between">
        <span className="text-sm">Order {orderNo}</span>
        <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-sm text-[#ad2525]">
          {itemCount}
        </span>
      </button>
      <button
        type="button"
        disabled={!canPlace}
        onClick={onPlace}
        className={
          canPlace
            ? "cursor-pointer rounded-full bg-white px-3 py-1 text-xs text-[#ad2525] transition hover:bg-[#f7eee2]"
            : "cursor-not-allowed rounded-full bg-white/40 px-3 py-1 text-xs text-[#ad2525]/50"
        }
      >
        Place
      </button>
    </div>
  );
}
