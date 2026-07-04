import { createContext, useContext } from 'react';

// Cart has been removed from KTS Traders.
// This stub keeps imports working without errors.
const CartContext = createContext({});

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }) {
  return (
    <CartContext.Provider value={{}}>
      {children}
    </CartContext.Provider>
  );
}
