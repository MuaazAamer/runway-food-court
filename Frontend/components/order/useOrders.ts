import { useEffect, useState } from "react";
import { getJson } from "../api";
import type { PlacedOrder } from "./PlacedOrderCard";

export function useOrders(path: string) {
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getJson<PlacedOrder[]>(path)
      .then((rows) => {
        if (!ignore) setOrders(rows);
      })
      .catch(() => {
        if (!ignore) {
          setOrders([]);
          setError("Could not load orders");
        }
      });
    return () => {
      ignore = true;
    };
  }, [path]);

  return { orders, setOrders, error, setError };
}
