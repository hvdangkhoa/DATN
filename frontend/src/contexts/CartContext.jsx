import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated, role } = useAuth();
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('cart_items');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedBranch, setSelectedBranch] = useState(() => {
    const saved = localStorage.getItem('selected_branch');
    return saved ? JSON.parse(saved) : { BranchId: 1, BranchName: 'Chi nhánh Quận 1 - Bến Nghé' };
  });

  // Lưu cart vào localStorage khi thay đổi
  useEffect(() => {
    localStorage.setItem('cart_items', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('selected_branch', JSON.stringify(selectedBranch));
  }, [selectedBranch]);

  // Nếu user là CUSTOMER đăng nhập, đồng bộ cart với backend
  useEffect(() => {
    if (isAuthenticated && role === 'CUSTOMER') {
      fetchBackendCart();
    }
  }, [isAuthenticated, role]);

  const fetchBackendCart = async () => {
    try {
      const res = await api.get('/cart');
      if (res.success && res.data && res.data.items) {
        // Map backend cart items
        const mapped = res.data.items.map(it => ({
          ItemId: it.ItemId,
          ItemName: it.ItemName,
          ImageUrl: it.ImageUrl,
          Price: it.Price,
          Quantity: it.Quantity,
          Notes: it.Notes || '',
          Subtotal: it.Subtotal
        }));
        if (mapped.length > 0) {
          setItems(mapped);
        }
      }
    } catch (err) {
      console.warn('Could not sync backend cart:', err.message);
    }
  };

  const addToCart = async (item, quantity = 1, notes = '') => {
    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.ItemId === item.ItemId);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].Quantity + quantity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          Quantity: newQty,
          Notes: notes || updated[existingIndex].Notes,
          Subtotal: newQty * (updated[existingIndex].Price || item.BasePrice),
        };
        return updated;
      } else {
        const price = item.PriceOverride !== null && item.PriceOverride !== undefined ? item.PriceOverride : item.BasePrice;
        return [
          ...prev,
          {
            ItemId: item.ItemId,
            ItemName: item.ItemName,
            ImageUrl: item.ImageUrl,
            Price: price,
            Quantity: quantity,
            Notes: notes,
            Subtotal: price * quantity,
          },
        ];
      }
    });

    // Nếu đăng nhập, gửi lên backend
    if (isAuthenticated && role === 'CUSTOMER') {
      try {
        await api.post('/cart/items', {
          itemId: item.ItemId,
          quantity,
          notes,
        });
      } catch (err) {
        console.warn('Failed to add to backend cart:', err.message);
      }
    }
  };

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeItem(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.ItemId === itemId) {
          return {
            ...item,
            Quantity: newQuantity,
            Subtotal: item.Price * newQuantity,
          };
        }
        return item;
      })
    );

    if (isAuthenticated && role === 'CUSTOMER') {
      try {
        await api.put(`/cart/items/${itemId}`, { quantity: newQuantity });
      } catch (err) {
        console.warn('Failed to update backend cart:', err.message);
      }
    }
  };

  const removeItem = async (itemId) => {
    setItems((prev) => prev.filter((item) => item.ItemId !== itemId));
    if (isAuthenticated && role === 'CUSTOMER') {
      try {
        await api.delete(`/cart/items/${itemId}`);
      } catch (err) {
        console.warn('Failed to delete backend cart item:', err.message);
      }
    }
  };

  const clearCart = async () => {
    setItems([]);
    localStorage.removeItem('cart_items');
    if (isAuthenticated && role === 'CUSTOMER') {
      try {
        await api.delete('/cart/clear');
      } catch (err) {
        console.warn('Failed to clear backend cart:', err.message);
      }
    }
  };

  const totalQuantity = items.reduce((sum, item) => sum + item.Quantity, 0);
  const subtotalAmount = items.reduce((sum, item) => sum + item.Price * item.Quantity, 0);
  const deliveryFee = subtotalAmount > 0 ? 15000 : 0;
  const grandTotal = subtotalAmount + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        items,
        selectedBranch,
        setSelectedBranch,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        totalQuantity,
        subtotalAmount,
        deliveryFee,
        grandTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
