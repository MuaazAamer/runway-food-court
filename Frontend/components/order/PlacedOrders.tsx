import PlacedOrderCard from "./PlacedOrderCard";
import { useOrders } from "./useOrders";

export default function PlacedOrders({
  onEdit,
  onDelete,
  onComplete,
}: {
  onEdit: (orderId: number) => Promise<void>;
  onDelete: (orderId: number) => Promise<void>;
  onComplete: (orderId: number) => Promise<void>;
}) {
  const { orders, setOrders, error, setError } = useOrders("/placed_orders/");

  async function change(orderId: number, action: (orderId: number) => Promise<void>, message: string, hide: boolean) {
    setError("");
    try {
      await action(orderId);
      if (hide) setOrders((current) => current.filter((order) => order.id !== orderId));
    } catch {
      setError(message);
    }
  }

  return (
    <section className="flex w-full flex-wrap justify-center gap-4" aria-label="Placed orders">
      {error && <p className="w-full text-center text-[#ad2525]">{error}</p>}
      {orders.map((order) => (
        <PlacedOrderCard
          key={order.id}
          order={order}
          onEdit={(orderId) => void change(orderId, onEdit, "Could not edit order", false)}
          onDelete={(orderId) => void change(orderId, onDelete, "Could not delete order", true)}
          onComplete={(orderId) => void change(orderId, onComplete, "Could not complete order", true)}
          ticket="view"
        />
      ))}
    </section>
  );
}
