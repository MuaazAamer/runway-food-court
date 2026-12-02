export type AdminPage = "order" | "inventory" | "analysis";

type AdminNavProps = {
  page: AdminPage;
  onChange: (page: AdminPage) => void;
  onLogout: () => void;
};

const items: { id: AdminPage; label: string }[] = [
  { id: "order", label: "Order" },
  { id: "inventory", label: "Inventory" },
  { id: "analysis", label: "Analysis" },
];

function Icon({ name }: { name: AdminPage }) {
  if (name === "order") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
        <path d="M6 4h9l3 3v13H6z" strokeLinejoin="round" />
        <path d="M15 4v4h4M9 12h6M9 16h6" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "inventory") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
        <path d="M3 8l9-4 9 4-9 4-9-4z" strokeLinejoin="round" />
        <path d="M3 8v8l9 4 9-4V8" strokeLinejoin="round" />
        <path d="M12 12v8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M4 19V5" strokeLinecap="round" />
      <path d="M4 19h16" strokeLinecap="round" />
      <path d="M8 16v-4M12 16V8M16 16v-6" strokeLinecap="round" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-[1.8]">
      <path d="M10 7V5H5v14h5v-2" strokeLinejoin="round" />
      <path d="M10 12h9" strokeLinecap="round" />
      <path d="M15 8l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AdminNav({ page, onChange, onLogout }: AdminNavProps) {
  return (
    <nav
      aria-label="Admin pages"
      className="flex w-full items-stretch justify-between gap-2 rounded-2xl bg-[#c45c5c] px-3 py-2"
    >
      {items.map((item) => {
        const selected = page === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={
              selected
                ? "relative flex flex-1 cursor-pointer items-center justify-center gap-2 px-3 py-2 text-sm text-white"
                : "flex flex-1 cursor-pointer items-center justify-center gap-2 px-3 py-2 text-sm text-white/75 transition hover:text-white"
            }
          >
            <Icon name={item.id} />
            <span>{item.label}</span>
            {selected && <span className="absolute right-8 bottom-0 left-8 h-0.5 rounded-full bg-white" />}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onLogout}
        className="flex cursor-pointer items-center justify-center gap-2 px-3 py-2 text-sm text-white/75 transition hover:text-white"
      >
        <LogoutIcon />
        <span>Logout</span>
      </button>
    </nav>
  );
}
