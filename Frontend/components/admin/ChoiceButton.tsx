export default function ChoiceButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        selected
          ? "shrink-0 cursor-pointer whitespace-nowrap rounded-full bg-[#ad2525] px-4 py-1.5 text-sm text-[#fff8ed]"
          : "shrink-0 cursor-pointer whitespace-nowrap rounded-full border border-[#ad2525] px-4 py-1.5 text-sm text-[#ad2525] transition hover:bg-[#ad2525] hover:text-[#fff8ed]"
      }
    >
      {children}
    </button>
  );
}
