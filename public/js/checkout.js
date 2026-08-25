/**
 * NovaMarket Multi-Step Checkout & Order Processing Module
 */

const Checkout = {
  currentStep: 1,
  formData: {
    fullName: '',
    email: '',
    address: '',
    city: '',
    zip: '',
    phone: '',
    paymentMethod: 'Credit Card'
  },
  lastCreatedOrder: null,

  init() {
    this.bindEvents();
  },

  startCheckout() {
    if (Cart.items.length === 0) {
      App.showToast('Your cart is empty. Add items before checkout.', 'error');
      return;
    }

    App.closeCartDrawer();
    this.currentStep = 1;
    this.prefillUserInfo();
    this.showStep(1);
    App.openModal('checkoutModal');
  },

  prefillUserInfo() {
    if (Auth.currentUser) {
      const u = Auth.currentUser;
      const nameInput = document.getElementById('coFullName');
      const emailInput = document.getElementById('coEmail');
      const addressInput = document.getElementById('coAddress');
      const phoneInput = document.getElementById('coPhone');

      if (nameInput && !nameInput.value) nameInput.value = u.name || '';
      if (emailInput && !emailInput.value) emailInput.value = u.email || '';
      if (addressInput && !addressInput.value) addressInput.value = u.address || '';
      if (phoneInput && !phoneInput.value) phoneInput.value = u.phone || '';
    }
  },

  showStep(stepNum) {
    this.currentStep = stepNum;

    // Step indicators
    for (let i = 1; i <= 3; i++) {
      const el = document.getElementById(`stepIndicator${i}`);
      const content = document.getElementById(`checkoutStep${i}`);
      if (el) {
        if (i <= stepNum) el.classList.add('active');
        else el.classList.remove('active');
      }
      if (content) {
        if (i === stepNum) content.classList.remove('hidden');
        else content.classList.add('hidden');
      }
    }

    if (stepNum === 3) {
      this.populateReviewStep();
    }
  },

  validateStep1() {
    const fullName = document.getElementById('coFullName').value.trim();
    const email = document.getElementById('coEmail').value.trim();
    const address = document.getElementById('coAddress').value.trim();
    const city = document.getElementById('coCity').value.trim();
    const zip = document.getElementById('coZip').value.trim();
    const phone = document.getElementById('coPhone').value.trim();

    if (!fullName || !email || !address || !city || !zip) {
      App.showToast('Please fill in all required shipping fields (*)', 'error');
      return false;
    }

    this.formData.fullName = fullName;
    this.formData.email = email;
    this.formData.address = `${address}, ${city}, ${zip}`;
    this.formData.phone = phone;
    return true;
  },

  populateReviewStep() {
    const recipientEl = document.getElementById('reviewRecipient');
    const emailEl = document.getElementById('reviewEmail');
    const paymentEl = document.getElementById('reviewPaymentMethod');
    const itemsMiniEl = document.getElementById('reviewItemsMini');

    if (recipientEl) recipientEl.textContent = `${this.formData.fullName} - ${this.formData.address}`;
    if (emailEl) emailEl.textContent = this.formData.email;
    if (paymentEl) paymentEl.textContent = this.formData.paymentMethod;

    if (itemsMiniEl) {
      itemsMiniEl.innerHTML = Cart.items.map(item => `
        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 6px 0; border-bottom: 1px dashed var(--border);">
          <span>${item.title} (x${item.quantity})</span>
          <strong>$${(item.price * item.quantity).toFixed(2)}</strong>
        </div>
      `).join('');
    }

    const { subtotal, discount, shipping, tax, total } = Cart.getTotals();
    const subtotalEl = document.getElementById('reviewSubtotal');
    const taxEl = document.getElementById('reviewTax');
    const shippingEl = document.getElementById('reviewShipping');
    const totalEl = document.getElementById('reviewGrandTotal');
    const discountRow = document.getElementById('reviewDiscountRow');
    const discountEl = document.getElementById('reviewDiscount');

    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    if (taxEl) taxEl.textContent = `$${tax.toFixed(2)}`;
    if (shippingEl) shippingEl.textContent = shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;

    if (discountRow) {
      if (Cart.appliedCoupon && discount > 0) {
        discountRow.classList.remove('hidden');
        if (discountEl) discountEl.textContent = `-$${discount.toFixed(2)}`;
      } else {
        discountRow.classList.add('hidden');
      }
    }
  },

  async placeOrder() {
    const submitBtn = document.getElementById('placeOrderSubmitBtn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing Order...';
    }

    try {
      const orderPayload = {
        items: Cart.items,
        customerName: this.formData.fullName,
        customerEmail: this.formData.email,
        shippingAddress: this.formData.address,
        paymentMethod: this.formData.paymentMethod,
        couponCode: Cart.appliedCoupon ? Cart.appliedCoupon.code : null
      };

      const res = await API.post('/api/orders', orderPayload);

      if (res.success && res.order) {
        this.lastCreatedOrder = res.order;
        Cart.clearCart();
        App.closeAllModals();

        // Populate Success Modal
        const orderNumEl = document.getElementById('successOrderNumber');
        const trackNumEl = document.getElementById('successTrackingNumber');
        const invoiceBtn = document.getElementById('downloadInvoiceBtn');

        if (orderNumEl) orderNumEl.textContent = res.order.orderNumber;
        if (trackNumEl) trackNumEl.textContent = res.order.trackingNumber;
        if (invoiceBtn) {
          invoiceBtn.href = `/api/orders/${res.order.id}/invoice`;
        }

        App.openModal('orderSuccessModal');
        App.showToast('🎉 Order placed successfully!', 'success');
      }
    } catch (err) {
      App.showToast(err.message || 'Failed to place order.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Complete & Place Order';
      }
    }
  },

  bindEvents() {
    // Proceed to Checkout button in Cart drawer
    const proceedBtn = document.getElementById('proceedToCheckoutBtn');
    if (proceedBtn) {
      proceedBtn.addEventListener('click', () => this.startCheckout());
    }

    // Step navigation buttons
    const nextToPaymentBtn = document.getElementById('nextToPaymentBtn');
    const backToShippingBtn = document.getElementById('backToShippingBtn');
    const nextToReviewBtn = document.getElementById('nextToReviewBtn');
    const backToPaymentBtn = document.getElementById('backToPaymentBtn');
    const checkoutForm = document.getElementById('checkoutForm');

    if (nextToPaymentBtn) {
      nextToPaymentBtn.addEventListener('click', () => {
        if (this.validateStep1()) {
          this.showStep(2);
        }
      });
    }

    if (backToShippingBtn) {
      backToShippingBtn.addEventListener('click', () => this.showStep(1));
    }

    if (nextToReviewBtn) {
      nextToReviewBtn.addEventListener('click', () => this.showStep(3));
    }

    if (backToPaymentBtn) {
      backToPaymentBtn.addEventListener('click', () => this.showStep(2));
    }

    // Payment method selector
    document.querySelectorAll('.payment-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.payment-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const radio = card.querySelector('input[type="radio"]');
        if (radio) {
          radio.checked = true;
          this.formData.paymentMethod = radio.value;
        }

        const mockCardFields = document.getElementById('mockCardFields');
        if (mockCardFields) {
          if (radio && radio.value === 'Credit Card') {
            mockCardFields.classList.remove('hidden');
          } else {
            mockCardFields.classList.add('hidden');
          }
        }
      });
    });

    // Form submit on Step 3
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.placeOrder();
      });
    }

    // Post-success navigation buttons
    const viewMyOrdersBtn = document.getElementById('viewMyOrdersAfterSuccessBtn');
    const continueShoppingBtn = document.getElementById('continueShoppingSuccessBtn');

    if (viewMyOrdersBtn) {
      viewMyOrdersBtn.addEventListener('click', () => {
        App.closeAllModals();
        App.openDashboard();
      });
    }

    if (continueShoppingBtn) {
      continueShoppingBtn.addEventListener('click', () => {
        App.closeAllModals();
      });
    }
  }
};
