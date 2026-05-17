import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  images: string[];
  quantity: number;
  stockQty: number;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id"> & { id?: string }) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  total: () => number;
  itemCount: () => number;
  mergeServerCart: (serverItems: CartItem[]) => void;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        const items = get().items;
        const existing = items.find((i) => i.productId === item.productId);
        if (existing) {
          set({
            items: items.map((i) =>
              i.productId === item.productId
                ? { ...i, quantity: Math.min(i.quantity + (item.quantity ?? 1), i.stockQty) }
                : i
            ),
          });
        } else {
          set({ items: [...items, { ...item, id: item.id ?? item.productId }] });
        }
      },

      updateQuantity: (productId, quantity) => {
        set({
          items: get().items.map((i) =>
            i.productId === productId ? { ...i, quantity } : i
          ),
        });
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((i) => i.productId !== productId) });
      },

      clearCart: () => set({ items: [] }),

      total: () =>
        get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),

      itemCount: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),

      mergeServerCart: (serverItems) => {
        const local = get().items;
        const merged = [...serverItems];

        for (const localItem of local) {
          const exists = merged.find((s) => s.productId === localItem.productId);
          if (!exists) {
            merged.push(localItem);
          } else {
            // Take the higher quantity
            exists.quantity = Math.max(exists.quantity, localItem.quantity);
          }
        }

        set({ items: merged });
      },
    }),
    {
      name: "cart-storage",
    }
  )
);
