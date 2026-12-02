import PlacedOrderCard from "./PlacedOrderCard";
import { useOrders } from "./useOrders";

export default function CompletedOrders() {
  const { orders, error } = useOrders("/completed_orders/?period=today");

  return (
    <section className="flex w-full flex-wrap justify-center gap-4" aria-label="Completed orders">
      {error && <p className="w-full text-center text-[#ad2525]">{error}</p>}
      {orders.map((order) => (
        <PlacedOrderCard key={order.id} order={order} />
      ))}
    </section>
  );
}
