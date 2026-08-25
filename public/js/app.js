/**
 * NovaMarket Main Application Orchestrator
 * Controls UI themes, modals, drawers, toasts, dashboard, and admin features
 */

const App = {
  init() {
    this.initTheme();
    this.bindGlobalEvents();

    // Initialize Submodules
    Auth.init();
    Cart.init();
    Products.init();
    Checkout.init();
  },

  // 1. Theme Management (Light / Dark)
  initTheme() {
    const savedTheme = localStorage.getItem('novamarket_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    this.updateThemeButtonUI(savedTheme);

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('novamarket_theme', newTheme);
        this.updateThemeButtonUI(newTheme);
      });
    }
  },

  updateThemeButtonUI(theme) {
    const themeLabel = document.getElementById('themeLabel');
    const toggleBtn = document.getElementById('themeToggleBtn');
    if (toggleBtn && themeLabel) {
      if (theme === 'dark') {
        toggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i> <span>Light Mode</span>';
      } else {
        toggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i> <span>Dark Mode</span>';
      }
    }
  },

  // 2. Modals & Drawer Controls
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  },

  closeAllModals() {
    document.querySelectorAll('.modal-overlay, .drawer-overlay').forEach(el => {
      el.classList.add('hidden');
    });
    document.body.style.overflow = '';
  },

  openCartDrawer() {
    const drawer = document.getElementById('cartDrawerOverlay');
    if (drawer) {
      drawer.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      Cart.render();
    }
  },

  closeCartDrawer() {
    const drawer = document.getElementById('cartDrawerOverlay');
    if (drawer) {
      drawer.classList.add('hidden');
      document.body.style.overflow = '';
    }
  },

  // 3. Toast Notifications
  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = '<i class="fa-solid fa-circle-info"></i>';
    if (type === 'success') icon = '<i class="fa-solid fa-circle-check text-success"></i>';
    if (type === 'error') icon = '<i class="fa-solid fa-circle-exclamation text-danger"></i>';

    toast.innerHTML = `
      ${icon}
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  // 4. User Dashboard
  async openDashboard() {
    if (!Auth.currentUser) {
      this.openModal('authModal');
      return;
    }

    const userNameEl = document.getElementById('dashUserName');
    const userEmailEl = document.getElementById('dashUserEmail');
    const profName = document.getElementById('profName');
    const profEmail = document.getElementById('profEmail');
    const profAddress = document.getElementById('profAddress');
    const profPhone = document.getElementById('profPhone');

    if (userNameEl) userNameEl.textContent = Auth.currentUser.name;
    if (userEmailEl) userEmailEl.textContent = Auth.currentUser.email;
    if (profName) profName.value = Auth.currentUser.name || '';
    if (profEmail) profEmail.value = Auth.currentUser.email || '';
    if (profAddress) profAddress.value = Auth.currentUser.address || '';
    if (profPhone) profPhone.value = Auth.currentUser.phone || '';

    this.openModal('dashboardModal');
    this.loadUserOrders();
  },

  async loadUserOrders() {
    const listEl = document.getElementById('ordersHistoryList');
    if (!listEl) return;

    listEl.innerHTML = '<div style="padding: 30px; text-align: center;"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><p>Loading order history...</p></div>';

    try {
      const res = await API.get('/api/orders/my-orders');
      if (res.success && res.orders) {
        if (res.orders.length === 0) {
          listEl.innerHTML = `
            <div class="empty-state-box">
              <div class="empty-icon"><i class="fa-solid fa-box-open"></i></div>
              <h3>No past orders found</h3>
              <p>You haven't placed any orders yet. Once you place an order, you can track it here.</p>
            </div>
          `;
          return;
        }

        listEl.innerHTML = res.orders.map(order => {
          let statusBadgeClass = 'badge-primary';
          if (order.status === 'Delivered') statusBadgeClass = 'badge-success';
          if (order.status === 'Shipped') statusBadgeClass = 'badge-warning';
          if (order.status === 'Cancelled') statusBadgeClass = 'badge-danger';

          const itemsHtml = (order.items || []).map(item => `
            <div style="display: flex; align-items: center; gap: 10px; padding: 4px 0;">
              <img src="${item.product_image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100'}" style="width: 40px; height: 40px; border-radius: 4px; object-fit: cover;">
              <div style="flex: 1;">
                <strong style="font-size: 0.85rem;">${item.product_title}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">Qty: ${item.quantity} × $${item.unit_price.toFixed(2)}</div>
              </div>
              <strong style="font-size: 0.85rem;">$${item.subtotal.toFixed(2)}</strong>
            </div>
          `).join('');

          return `
            <div class="order-history-card">
              <div class="order-card-header">
                <div>
                  <strong>Order ${order.order_number}</strong>
                  <div style="font-size: 0.75rem; color: var(--text-muted);">Placed on ${new Date(order.created_at).toLocaleDateString()}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span class="badge ${statusBadgeClass}">${order.status}</span>
                  <a href="/api/orders/${order.id}/invoice" target="_blank" class="btn btn-sm btn-outline" title="Download Invoice">
                    <i class="fa-solid fa-file-pdf"></i> Invoice
                  </a>
                </div>
              </div>

              <div style="margin: 10px 0;">
                ${itemsHtml}
              </div>

              <div style="display: flex; justify-content: space-between; border-top: 1px dashed var(--border); padding-top: 8px; font-size: 0.85rem;">
                <span style="color: var(--text-muted);">Tracking: <code>${order.tracking_number || 'TRK-PENDING'}</code></span>
                <strong>Grand Total: <span class="text-success">$${order.total.toFixed(2)}</span></strong>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (err) {
      listEl.innerHTML = '<p class="text-danger">Failed to load order history.</p>';
    }
  },

  // 5. Admin Panel Management
  async openAdminModal() {
    if (!Auth.currentUser || Auth.currentUser.role !== 'admin') {
      this.showToast('Admin authorization required.', 'error');
      return;
    }

    this.openModal('adminModal');
    this.loadAdminOrders();
  },

  async loadAdminOrders() {
    const tbody = document.getElementById('adminOrdersTableBody');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding: 20px;"><i class="fa-solid fa-spinner fa-spin"></i> Loading all store orders...</td></tr>';

    try {
      const res = await API.get('/api/admin/orders');
      if (res.success && res.orders) {
        if (res.orders.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-center">No orders have been placed yet.</td></tr>';
          return;
        }

        tbody.innerHTML = res.orders.map(order => `
          <tr>
            <td><strong>${order.order_number}</strong></td>
            <td>
              <div>${order.user_name}</div>
              <small class="text-muted">${order.user_email}</small>
            </td>
            <td><strong>$${order.total.toFixed(2)}</strong></td>
            <td>
              <select onchange="App.updateOrderStatus(${order.id}, this.value)" style="padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;">
                <option value="Processing" ${order.status === 'Processing' ? 'selected' : ''}>Processing</option>
                <option value="Confirmed" ${order.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                <option value="Out for Delivery" ${order.status === 'Out for Delivery' ? 'selected' : ''}>Out for Delivery</option>
                <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </td>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
            <td>
              <a href="/api/orders/${order.id}/invoice" target="_blank" class="btn btn-sm btn-outline"><i class="fa-solid fa-receipt"></i></a>
            </td>
          </tr>
        `).join('');
      }
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-danger text-center">Failed to load admin orders.</td></tr>';
    }
  },

  async updateOrderStatus(orderId, newStatus) {
    try {
      const res = await API.patch(`/api/admin/orders/${orderId}/status`, { status: newStatus });
      if (res.success) {
        this.showToast(`Order status updated to '${newStatus}'`, 'success');
      }
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  },

  // 6. Global Event Listeners
  bindGlobalEvents() {
    // Brand Home Link
    const brandHomeLink = document.getElementById('brandHomeLink');
    if (brandHomeLink) {
      brandHomeLink.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // User Menu Dropdown Toggle
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userDropdown = document.getElementById('userDropdown');

    if (userMenuBtn && userDropdown) {
      userMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!Auth.currentUser) {
          this.openModal('authModal');
        } else {
          userDropdown.classList.toggle('hidden');
        }
      });

      document.addEventListener('click', (e) => {
        if (!userMenuBtn.contains(e.target) && !userDropdown.contains(e.target)) {
          userDropdown.classList.add('hidden');
        }
      });
    }

    // Cart Drawer Toggle
    const cartDrawerBtn = document.getElementById('cartDrawerBtn');
    const closeCartBtn = document.getElementById('closeCartBtn');
    const cartDrawerOverlay = document.getElementById('cartDrawerOverlay');

    if (cartDrawerBtn) {
      cartDrawerBtn.addEventListener('click', () => this.openCartDrawer());
    }

    if (closeCartBtn) {
      closeCartBtn.addEventListener('click', () => this.closeCartDrawer());
    }

    if (cartDrawerOverlay) {
      cartDrawerOverlay.addEventListener('click', (e) => {
        if (e.target === cartDrawerOverlay) this.closeCartDrawer();
      });
    }

    // Modal Close Buttons & Backdrop Clicks
    document.querySelectorAll('.modal-close-btn').forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeAllModals();
      });
    });

    // Nav Item actions
    const navDashboardBtn = document.getElementById('navDashboardBtn');
    const navAdminBtn = document.getElementById('navAdminBtn');

    if (navDashboardBtn) {
      navDashboardBtn.addEventListener('click', () => {
        userDropdown.classList.add('hidden');
        this.openDashboard();
      });
    }

    if (navAdminBtn) {
      navAdminBtn.addEventListener('click', () => {
        userDropdown.classList.add('hidden');
        this.openAdminModal();
      });
    }

    // Dashboard Tabs
    const tabOrdersHistoryBtn = document.getElementById('tabOrdersHistoryBtn');
    const tabProfileSettingsBtn = document.getElementById('tabProfileSettingsBtn');
    const dashOrdersSection = document.getElementById('dashOrdersSection');
    const dashProfileSection = document.getElementById('dashProfileSection');

    if (tabOrdersHistoryBtn && tabProfileSettingsBtn) {
      tabOrdersHistoryBtn.addEventListener('click', () => {
        tabOrdersHistoryBtn.classList.add('active');
        tabProfileSettingsBtn.classList.remove('active');
        dashOrdersSection.classList.remove('hidden');
        dashProfileSection.classList.add('hidden');
      });

      tabProfileSettingsBtn.addEventListener('click', () => {
        tabProfileSettingsBtn.classList.add('active');
        tabOrdersHistoryBtn.classList.remove('active');
        dashProfileSection.classList.remove('hidden');
        dashOrdersSection.classList.add('hidden');
      });
    }

    // Admin Tabs
    const adminTabOrdersBtn = document.getElementById('adminTabOrdersBtn');
    const adminTabNewProductBtn = document.getElementById('adminTabNewProductBtn');
    const adminOrdersSection = document.getElementById('adminOrdersSection');
    const adminNewProductSection = document.getElementById('adminNewProductSection');

    if (adminTabOrdersBtn && adminTabNewProductBtn) {
      adminTabOrdersBtn.addEventListener('click', () => {
        adminTabOrdersBtn.classList.add('active');
        adminTabNewProductBtn.classList.remove('active');
        adminOrdersSection.classList.remove('hidden');
        adminNewProductSection.classList.add('hidden');
        this.loadAdminOrders();
      });

      adminTabNewProductBtn.addEventListener('click', () => {
        adminTabNewProductBtn.classList.add('active');
        adminTabOrdersBtn.classList.remove('active');
        adminNewProductSection.classList.remove('hidden');
        adminOrdersSection.classList.add('hidden');
      });
    }

    // Admin Add Product Form Submit
    const adminAddProductForm = document.getElementById('adminAddProductForm');
    if (adminAddProductForm) {
      adminAddProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
          title: document.getElementById('admTitle').value.trim(),
          category: document.getElementById('admCategory').value,
          price: parseFloat(document.getElementById('admPrice').value),
          original_price: parseFloat(document.getElementById('admOriginalPrice').value) || null,
          stock: parseInt(document.getElementById('admStock').value, 10) || 10,
          image_url: document.getElementById('admImageUrl').value.trim(),
          description: document.getElementById('admDescription').value.trim(),
          featured: document.getElementById('admFeatured').checked
        };

        try {
          const res = await API.post('/api/products', payload);
          if (res.success) {
            this.showToast('New product created successfully!', 'success');
            adminAddProductForm.reset();
            this.closeModal('adminModal');
            Products.fetchProducts();
          }
        } catch (err) {
          this.showToast(err.message, 'error');
        }
      });
    }

    // Keyboard ESC key to close modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeAllModals();
      }
    });
  }
};

// Initialize application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
