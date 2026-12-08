import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { PRODUCTS } from '../data';
import type { CartItem, ProductId, UkFootSize } from '../types/insoleace';

const CART_STORAGE_KEY = 'insoleace_cart_v1';

const VALID_PRODUCT_KEYS = new Set<ProductId>(['eva', 'mcr']);
const VALID_COLOURS = new Set<'Black' | 'Brown'>(['Black', 'Brown']);
const VALID_SIZES = new Set<UkFootSize>([
  'UK 3',
  'UK 4',
  'UK 5',
  'UK 6',
  'UK 7',
  'UK 8',
  'UK 9',
  'UK 10',
  'UK 11',
  'UK 12',
]);

export type AddCartItemInput = Omit<CartItem, 'quantity'> & {
  quantity?: number;
};

export interface CartContextValue {
  items: CartItem[];
  addItem: (item: AddCartItemInput, openDrawerOnAdd?: boolean) => void;
  updateQty: (lineKeyOrIndex: string | number, nextQty: number) => void;
  removeItem: (lineKeyOrIndex: string | number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotalInr: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function getCartLineKey(
  item: Pick<CartItem, 'productKey' | 'variationId' | 'colour'>
): string {
  return `${item.productKey}:${item.variationId}:${item.colour ?? 'default'}`;
}

export function resolveProductVariation(
  productKey: ProductId,
  footSize: UkFootSize,
  colour?: 'Black' | 'Brown'
): Omit<CartItem, 'quantity'> {
  const product = PRODUCTS[productKey];
  const variation =
    product.variations.find((v) => v.footSize === footSize) ?? product.variations[0];

  let resolvedColour: 'Black' | 'Brown' | undefined;
  if (product.colours && product.colours.length > 0) {
    resolvedColour =
      colour && product.colours.includes(colour) ? colour : product.colours[0];
  }

  return {
    productKey: product.key,
    productId: product.id,
    variationId: variation.id,
    name: product.homeCardName || product.name,
    slug: product.slug,
    footSize: variation.footSize,
    ...(resolvedColour ? { colour: resolvedColour } : {}),
    priceInr: variation.priceInr,
    regularPriceInr: variation.regularPriceInr,
    imageUrl: product.images[0]?.src ?? product.studioCutoutUrl,
  };
}

function isValidCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;

  if (
    typeof candidate.productKey !== 'string' ||
    !VALID_PRODUCT_KEYS.has(candidate.productKey as ProductId)
  ) {
    return false;
  }
  if (typeof candidate.productId !== 'number' || !Number.isFinite(candidate.productId)) {
    return false;
  }
  if (typeof candidate.variationId !== 'number' || !Number.isFinite(candidate.variationId)) {
    return false;
  }
  if (typeof candidate.name !== 'string' || candidate.name.trim().length === 0) {
    return false;
  }
  if (typeof candidate.slug !== 'string' || candidate.slug.trim().length === 0) {
    return false;
  }
  if (
    typeof candidate.footSize !== 'string' ||
    !VALID_SIZES.has(candidate.footSize as UkFootSize)
  ) {
    return false;
  }
  if (
    candidate.colour !== undefined &&
    (typeof candidate.colour !== 'string' ||
      !VALID_COLOURS.has(candidate.colour as 'Black' | 'Brown'))
  ) {
    return false;
  }
  if (
    typeof candidate.priceInr !== 'number' ||
    !Number.isFinite(candidate.priceInr) ||
    candidate.priceInr < 0
  ) {
    return false;
  }
  if (
    typeof candidate.regularPriceInr !== 'number' ||
    !Number.isFinite(candidate.regularPriceInr) ||
    candidate.regularPriceInr < 0
  ) {
    return false;
  }
  if (
    typeof candidate.quantity !== 'number' ||
    !Number.isFinite(candidate.quantity) ||
    candidate.quantity < 1
  ) {
    return false;
  }
  if (typeof candidate.imageUrl !== 'string' || candidate.imageUrl.trim().length === 0) {
    return false;
  }

  return true;
}

function readStoredCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: CartItem[] = [];
    for (const entry of parsed) {
      if (isValidCartItem(entry)) {
        valid.push({
          productKey: entry.productKey,
          productId: entry.productId,
          variationId: entry.variationId,
          name: entry.name,
          slug: entry.slug,
          footSize: entry.footSize,
          ...(entry.colour ? { colour: entry.colour } : {}),
          priceInr: entry.priceInr,
          regularPriceInr: entry.regularPriceInr,
          quantity: Math.max(1, Math.floor(entry.quantity)),
          imageUrl: entry.imageUrl,
        });
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStoredCart());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [items]);

  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const addItem = useCallback(
    (incoming: AddCartItemInput, openDrawerOnAdd = true) => {
      const rawQty = incoming.quantity ?? 1;
      const qtyToAdd = Number.isFinite(rawQty)
        ? Math.max(1, Math.floor(rawQty))
        : 1;
      const safePriceInr = Number.isFinite(incoming.priceInr)
        ? Math.max(0, incoming.priceInr)
        : 0;
      const safeRegularPriceInr = Number.isFinite(incoming.regularPriceInr)
        ? Math.max(0, incoming.regularPriceInr)
        : safePriceInr;
      const sanitized: CartItem = {
        productKey: incoming.productKey,
        productId: incoming.productId,
        variationId: incoming.variationId,
        name: incoming.name,
        slug: incoming.slug,
        footSize: incoming.footSize,
        ...(incoming.colour ? { colour: incoming.colour } : {}),
        priceInr: safePriceInr,
        regularPriceInr: safeRegularPriceInr,
        quantity: qtyToAdd,
        imageUrl: incoming.imageUrl,
      };
      const targetKey = getCartLineKey(sanitized);

      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) => getCartLineKey(item) === targetKey
        );
        if (existingIndex === -1) {
          return [...prev, sanitized];
        }
        return prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: item.quantity + qtyToAdd }
            : item
        );
      });

      if (openDrawerOnAdd) {
        setIsDrawerOpen(true);
      }
    },
    []
  );

  const updateQty = useCallback((lineKeyOrIndex: string | number, nextQty: number) => {
    if (!Number.isFinite(nextQty)) {
      return;
    }
    const normalizedQty = Math.floor(nextQty);
    setItems((prev) => {
      if (normalizedQty <= 0) {
        return prev.filter((item, idx) =>
          typeof lineKeyOrIndex === 'number'
            ? idx !== lineKeyOrIndex
            : getCartLineKey(item) !== lineKeyOrIndex
        );
      }
      return prev.map((item, idx) => {
        const matches =
          typeof lineKeyOrIndex === 'number'
            ? idx === lineKeyOrIndex
            : getCartLineKey(item) === lineKeyOrIndex;
        return matches ? { ...item, quantity: normalizedQty } : item;
      });
    });
  }, []);

  const removeItem = useCallback((lineKeyOrIndex: string | number) => {
    setItems((prev) =>
      prev.filter((item, idx) =>
        typeof lineKeyOrIndex === 'number'
          ? idx !== lineKeyOrIndex
          : getCartLineKey(item) !== lineKeyOrIndex
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalInr = useMemo(
    () => items.reduce((sum, item) => sum + item.priceInr * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      totalItems,
      subtotalInr,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
    }),
    [
      items,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      totalItems,
      subtotalInr,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
