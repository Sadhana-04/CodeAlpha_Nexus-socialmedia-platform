/**
 * NovaMarket Shopping Cart Module
 * Handles cart state, local persistence, coupon codes, and pricing calculations
 */

const Cart = {
  items: [],
  appliedCoupon: null,

  init() {
    this.loadCart();
    this.bindEvents();
    this.render();
  },

  loadCart() {
    try {
      const saved = localStorage.getItem('novamarket_cart');
      this.items = saved ? JSON.parse(saved) : [];
      const savedCoupon = localStorage.getItem('novamarket_coupon');
      this.appliedCoupon = savedCoupon ? JSON.parse(savedCoupon) : null;
    } catch (e) {
      this.items = [];
      this.appliedCoupon = null;
    }
  },

  saveCart() {
    localStorage.setItem('novamarket_cart', JSON.stringify(this.items));
    if (this.appliedCoupon) {
      localStorage.setItem('novamarket_coupon', JSON.stringify(this.appliedCoupon));
    } else {
      localStorage.removeItem('novamarket_coupon');
    }
  },

  addItem(product, quantity = 1) {
    const qty = parseInt(quantity, 10) || 1;
    const existingIndex = this.items.findIndex(item => item.id === product.id);

    if (existingIndex > -1) {
      const currentQty = this.items[existingIndex].quantity;
      const maxStock = product.stock || 99;
      if (currentQty + qty > maxStock) {
        App.showToast(`Only ${maxStock} items available in stock.`, 'error');
        return;
      }
      this.items[existingIndex].quantity += qty;
    } else {
      this.items.push({
        id: product.id,
        title: product.title,
        price: parseFloat(product.price),
        image_url: product.image_url,
        category: product.category,
        stock: product.stock || 10,
        quantity: qty
      });
    }

    this.saveCart();
    this.render();
    App.showToast(`"${product.title}" added to cart!`, 'success');
  },

  updateQty(productId, delta) {
    const item = this.items.find(i => i.id === productId);
    if (!item) return;

    const newQty = item.quantity + delta;
    if (newQty <= 0) {
      this.removeItem(productId);
    } else if (newQty > (item.stock || 99)) {
      App.showToast(`Cannot exceed available stock of ${item.stock}.`, 'error');
    } else {
      item.quantity = newQty;
      this.saveCart();
      this.render();
    }
  },

  removeItem(productId) {
    this.items = this.items.filter(i => i.id !== productId);
    this.saveCart();
    this.render();
    App.showToast('Item removed from cart.', 'info');
  },

  clearCart() {
    this.items = [];
    this.appliedCoupon = null;
    this.saveCart();
    this.render();
  },

  async applyCoupon(code) {
    if (!code || !code.trim()) {
      App.showToast('Please enter a coupon code.', 'error');
      return;
    }

    const { subtotal } = this.getTotals();
    try {
      const res = await API.post('/api/coupons/validate', {
        code: code.trim(),
        subtotal
      });

      if (res.success) {
        this.appliedCoupon = {
          code: res.code,
          discount: res.discount,
          description: res.description
        };
        this.saveCart();
        this.render();
        App.showToast(res.message, 'success');
      }
    } catch (err) {
      App.showToast(err.message, 'error');
    }
  },

  removeCoupon() {
    this.appliedCoupon = null;
    this.saveCart();
    this.render();
    App.showToast('Coupon removed.', 'info');
  },

  getTotals() {
    const subtotal = this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let discount = 0;

    if (this.appliedCoupon) {
      discount = Math.min(this.appliedCoupon.discount, subtotal);
    }

    const discountedSubtotal = Math.max(0, subtotal - discount);
    const shipping = subtotal > 75 || subtotal === 0 ? 0 : 9.99;
    const tax = parseFloat((discountedSubtotal * 0.08).toFixed(2));
    const total = subtotal === 0 ? 0 : parseFloat((discountedSubtotal + shipping + tax).toFixed(2));
    const totalItems = this.items.reduce((sum, item) => sum + item.quantity, 0);

    return {
      subtotal: parseFloat(subtotal.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      discountedSubtotal: parseFloat(discountedSubtotal.toFixed(2)),
      shipping,
      tax,
      total,
      totalItems
    };
  },

  render() {
    const { subtotal, discount, shipping, tax, total, totalItems } = this.getTotals();

    // 1. Update Header Badges & Labels
    const cartBadge = document.getElementById('cartCountBadge');
    const headerCartTotal = document.getElementById('headerCartTotal');
    const cartDrawerCount = document.getElementById('cartDrawerCount');

    if (cartBadge) cartBadge.textContent = totalItems;
    if (headerCartTotal) headerCartTotal.textContent = `$${subtotal.toFixed(2)}`;
    if (cartDrawerCount) cartDrawerCount.textContent = totalItems;

    // 2. Free Shipping Progress Bar
    const shippingProgressText = document.getElementById('shippingProgressText');
    const shippingProgressBar = document.getElementById('shippingProgressBar');
    if (shippingProgressText && shippingProgressBar) {
      if (subtotal >= 75) {
        shippingProgressText.innerHTML = '🎉 You qualify for <strong>FREE Express Shipping!</strong>';
        shippingProgressBar.style.width = '100%';
        shippingProgressBar.style.backgroundColor = 'var(--success)';
      } else {
        const remaining = (75 - subtotal).toFixed(2);
        const percent = Math.min(100, Math.round((subtotal / 75) * 100));
        shippingProgressText.innerHTML = `Add <strong>$${remaining}</strong> more for Free Shipping!`;
        shippingProgressBar.style.width = `${percent}%`;
        shippingProgressBar.style.backgroundColor = 'var(--primary)';
      }
    }

    // 3. Render Cart Items List
    const cartList = document.getElementById('cartItemsList');
    const cartFooter = document.getElementById('cartFooter');

    if (cartList) {
      if (this.items.length === 0) {
        cartList.innerHTML = `
          <div class="empty-state-box" style="padding: 40px 10px;">
            <div class="empty-icon" style="font-size: 2.5rem;"><i class="fa-solid fa-bag-shopping"></i></div>
            <h4>Your cart is empty</h4>
            <p style="font-size: 0.85rem; color: var(--text-muted); margin: 6px 0 16px;">Looks like you haven't added anything to your cart yet.</p>
            <button onclick="App.closeCartDrawer();" class="btn btn-sm btn-primary">Start Exploring</button>
          </div>
        `;
        if (cartFooter) cartFooter.classList.add('hidden');
      } else {
        if (cartFooter) cartFooter.classList.remove('hidden');
        cartList.innerHTML = this.items.map(item => `
          <div class="cart-item-row" data-id="${item.id}">
            <img src="${item.image_url}" alt="${item.title}" class="cart-item-thumb">
            <div class="cart-item-info">
              <h5>${item.title}</h5>
              <div class="cart-item-price">$${item.price.toFixed(2)}</div>
              <div class="cart-qty-controls">
                <button class="qty-btn" onclick="Cart.updateQty(${item.id}, -1)">-</button>
                <span class="qty-value">${item.quantity}</span>
                <button class="qty-btn" onclick="Cart.updateQty(${item.id}, 1)">+</button>
              </div>
            </div>
            <button class="btn-remove-item" onclick="Cart.removeItem(${item.id})" aria-label="Remove Item">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        `).join('');
      }
    }

    // 4. Update Summary Rows
    const subtotalEl = document.getElementById('cartSubtotal');
    const taxEl = document.getElementById('cartTax');
    const shippingEl = document.getElementById('cartShipping');
    const totalEl = document.getElementById('cartGrandTotal');
    const discountRow = document.getElementById('cartDiscountRow');
    const discountEl = document.getElementById('cartDiscount');
    const couponCodeEl = document.getElementById('appliedCouponCode');

    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    if (taxEl) taxEl.textContent = `$${tax.toFixed(2)}`;
    if (shippingEl) shippingEl.textContent = shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

    if (discountRow) {
      if (this.appliedCoupon && discount > 0) {
        discountRow.classList.remove('hidden');
        if (couponCodeEl) couponCodeEl.textContent = this.appliedCoupon.code;
        if (discountEl) discountEl.textContent = `-$${discount.toFixed(2)}`;
      } else {
        discountRow.classList.add('hidden');
      }
    }
  },

  bindEvents() {
    const applyCouponBtn = document.getElementById('applyCouponBtn');
    const couponInput = document.getElementById('couponInput');
    const clearCartBtn = document.getElementById('clearCartBtn');

    if (applyCouponBtn && couponInput) {
      applyCouponBtn.addEventListener('click', () => {
        this.applyCoupon(couponInput.value);
      });
      couponInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.applyCoupon(couponInput.value);
        }
      });
    }

    if (clearCartBtn) {
      clearCartBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear your cart?')) {
          this.clearCart();
        }
      });
    }
  }
};
