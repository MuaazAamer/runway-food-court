import { useEffect, useState } from "react";
import { getJson, postJson } from "../api";
import { MenuItemCard } from "../item/Item";
import { imageForCode } from "../item/itemImage";
import NavBar, { type UserPage } from "../nav/NavBar";
import CompletedOrders from "../order/CompletedOrders";
import PlacedOrders from "../order/PlacedOrders";
import OrderSheet from "../order/OrderSheet";
import type { OrderLineItem } from "../order/OrderLine";

type MenuItem = {
  id: number;
  code: string;
  name: string;
};

type ActiveOrder = {
  id: number;
  order_no: number | null;
  table_no: number | null;
  is_parcel: number;
  item_count: number;
  status: string;
  items: OrderLineItem[];
};

type AddLine = {
  item_id: number;
  label: string | null;
  qty: number;
  count: number;
};

export default function User({ onLogout }: { onLogout: () => void }) {
  const [page, setPage] = useState<UserPage>("place");
  const [items, setItems] = useState<MenuItem[]>([]);
  const [itemsError, setItemsError] = useState("");
  const [activeOrder, setActiveOrder] = useState<ActiveOrder | null>(null);
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    let ignore = false;
    getJson<MenuItem[]>("/items/")
      .then((rows) => {
        if (!ignore) setItems(rows);
      })
      .catch(() => {
        if (!ignore) setItemsError("Could not load items");
      });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    getJson<ActiveOrder>("/active_order/")
      .then((order) => {
        if (!ignore) setActiveOrder(order);
      })
      .catch(() => {
        if (!ignore) setActiveOrder(null);
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function saveOrder(path: string, body: unknown, message: string) {
    setOrderError("");
    try {
      setActiveOrder(await postJson<ActiveOrder>(path, body));
    } catch {
      setOrderError(message);
    }
  }

  async function saveSeating(tableNo: number | null, isParcel: number) {
    await saveOrder("/active_order_seating/", { table_no: tableNo, is_parcel: isParcel }, "Could not save table");
  }

  async function placeOrder(tableNo: number | null, isParcel: number) {
    setOrderError("");
    try {
      await postJson("/place_active_order/", { table_no: tableNo, is_parcel: isParcel });
      try {
        setActiveOrder(await getJson<ActiveOrder>("/active_order/"));
      } catch {
        setActiveOrder(null);
      }
    } catch {
      setOrderError("Could not place order");
    }
  }

  function completeOrder(orderId: number) {
    return postJson(`/complete_active_order/${orderId}`);
  }

  function deleteOrder(orderId: number) {
    return postJson(`/delete_active_order/${orderId}`);
  }

  async function editOrder(orderId: number) {
    setActiveOrder(await postJson<ActiveOrder>(`/reopen_active_order/${orderId}`));
    setPage("place");
  }

  async function removeFromOrder(line: OrderLineItem) {
    setOrderError("");
    try {
      const order = await postJson<ActiveOrder>("/remove_active_order_item/", {
        item_id: line.item_id,
        label: line.label,
      });
      setActiveOrder(order.item_count > 0 ? order : null);
    } catch {
      setOrderError("Could not delete item");
    }
  }

  async function addToOrder(line: AddLine) {
    setOrderError("");
    try {
      setActiveOrder(await postJson<ActiveOrder>("/add_active_order/", line));
    } catch (error) {
      setOrderError("Could not add item");
      throw error;
    }
  }

  const showOrder = page === "place" && activeOrder;

  return (
    <main className={`relative min-h-screen bg-[#eadfce] ${showOrder ? "pb-16" : ""}`}>
      <div className="dot-pattern pointer-events-none absolute inset-0 z-0 opacity-35" />
      <header className="relative z-10 w-full px-5 pt-8">
        <NavBar page={page} onChange={setPage} onLogout={onLogout} />
      </header>
      <div className="relative z-10 flex justify-center px-6 py-10">
        {page === "place" && (
          <section className="grid w-full grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Place order">
            {itemsError && <p className="col-span-full text-[#ad2525]">{itemsError}</p>}
            {orderError && <p className="col-span-full text-[#ad2525]">{orderError}</p>}
            {items.map((item) => (
              <MenuItemCard
                key={item.id}
                itemId={item.id}
                code={item.code}
                name={item.name}
                imageUrl={imageForCode(item.code)}
                onAdd={addToOrder}
              />
            ))}
          </section>
        )}
        {page === "view" && <PlacedOrders onEdit={editOrder} onDelete={deleteOrder} onComplete={completeOrder} />}
        {page === "completed" && <CompletedOrders />}
      </div>
      {showOrder && (
        <OrderSheet
          orderNo={activeOrder.order_no}
          itemCount={activeOrder.item_count}
          items={activeOrder.items ?? []}
          tableNo={activeOrder.table_no ?? null}
          isParcel={activeOrder.is_parcel ?? 0}
          onPlace={(tableNo, isParcel) => void placeOrder(tableNo, isParcel)}
          onSeating={(tableNo, isParcel) => void saveSeating(tableNo, isParcel)}
          onDelete={(line) => void removeFromOrder(line)}
        />
      )}
    </main>
  );
}
