/**
 * NovaMarket Authentication & User State Module
 */

const Auth = {
  currentUser: null,

  init() {
    this.checkSession();
    this.bindEvents();
  },

  checkSession() {
    const savedUser = localStorage.getItem('novamarket_user');
    const token = localStorage.getItem('novamarket_token');

    if (savedUser && token) {
      try {
        this.currentUser = JSON.parse(savedUser);
        this.updateAuthUI();
        // Verify with server in background
        this.fetchProfile();
      } catch (e) {
        this.logout();
      }
    } else {
      this.updateAuthUI();
    }
  },

  async fetchProfile() {
    try {
      const res = await API.get('/api/auth/me');
      if (res.success && res.user) {
        this.currentUser = res.user;
        localStorage.setItem('novamarket_user', JSON.stringify(this.currentUser));
        this.updateAuthUI();
      }
    } catch (e) {
      if (e.message.includes('expired') || e.message.includes('token')) {
        this.logout();
      }
    }
  },

  async login(email, password) {
    try {
      const res = await API.post('/api/auth/login', { email, password });
      if (res.success) {
        localStorage.setItem('novamarket_token', res.token);
        localStorage.setItem('novamarket_user', JSON.stringify(res.user));
        this.currentUser = res.user;
        this.updateAuthUI();
        App.closeAllModals();
        App.showToast(`Welcome back, ${res.user.name}!`, 'success');
        return true;
      }
    } catch (err) {
      App.showToast(err.message, 'error');
      return false;
    }
  },

  async register(userData) {
    try {
      const res = await API.post('/api/auth/register', userData);
      if (res.success) {
        localStorage.setItem('novamarket_token', res.token);
        localStorage.setItem('novamarket_user', JSON.stringify(res.user));
        this.currentUser = res.user;
        this.updateAuthUI();
        App.closeAllModals();
        App.showToast('Account created successfully!', 'success');
        return true;
      }
    } catch (err) {
      App.showToast(err.message, 'error');
      return false;
    }
  },

  logout() {
    localStorage.removeItem('novamarket_token');
    localStorage.removeItem('novamarket_user');
    this.currentUser = null;
    this.updateAuthUI();
    App.closeAllModals();
    App.showToast('You have been signed out.', 'info');
  },

  async updateProfile(profileData) {
    try {
      const res = await API.put('/api/auth/profile', profileData);
      if (res.success) {
        this.currentUser = res.user;
        localStorage.setItem('novamarket_user', JSON.stringify(this.currentUser));
        this.updateAuthUI();
        App.showToast('Profile updated successfully!', 'success');
        return true;
      }
    } catch (err) {
      App.showToast(err.message, 'error');
      return false;
    }
  },

  updateAuthUI() {
    const userBtnLabel = document.getElementById('userBtnLabel');
    const userDropdownHeader = document.getElementById('userDropdownHeader');
    const navDashboardBtn = document.getElementById('navDashboardBtn');
    const navAdminBtn = document.getElementById('navAdminBtn');
    const navLogoutBtn = document.getElementById('navLogoutBtn');
    const navLoginBtn = document.getElementById('navLoginBtn');

    if (this.currentUser) {
      if (userBtnLabel) userBtnLabel.textContent = this.currentUser.name.split(' ')[0];
      if (userDropdownHeader) {
        userDropdownHeader.innerHTML = `
          <p class="user-name-display">${this.currentUser.name}</p>
          <span class="user-email-display">${this.currentUser.email}</span>
        `;
      }
      if (navDashboardBtn) navDashboardBtn.classList.remove('hidden');
      if (navLogoutBtn) navLogoutBtn.classList.remove('hidden');
      if (navLoginBtn) navLoginBtn.classList.add('hidden');

      if (this.currentUser.role === 'admin' && navAdminBtn) {
        navAdminBtn.classList.remove('hidden');
      } else if (navAdminBtn) {
        navAdminBtn.classList.add('hidden');
      }
    } else {
      if (userBtnLabel) userBtnLabel.textContent = 'Sign In';
      if (userDropdownHeader) {
        userDropdownHeader.innerHTML = `
          <p class="user-name-display">Guest Visitor</p>
          <span class="user-email-display">Sign in to save orders & cart</span>
        `;
      }
      if (navDashboardBtn) navDashboardBtn.classList.add('hidden');
      if (navLogoutBtn) navLogoutBtn.classList.add('hidden');
      if (navAdminBtn) navAdminBtn.classList.add('hidden');
      if (navLoginBtn) navLoginBtn.classList.remove('hidden');
    }
  },

  bindEvents() {
    // Tab switching in Auth Modal
    const tabLoginBtn = document.getElementById('tabLoginBtn');
    const tabRegisterBtn = document.getElementById('tabRegisterBtn');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (tabLoginBtn && tabRegisterBtn) {
      tabLoginBtn.addEventListener('click', () => {
        tabLoginBtn.classList.add('active');
        tabRegisterBtn.classList.remove('active');
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
      });

      tabRegisterBtn.addEventListener('click', () => {
        tabRegisterBtn.classList.add('active');
        tabLoginBtn.classList.remove('active');
        registerForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
      });
    }

    // Demo Accounts Quick 1-Click Login
    const demoCustomerBtn = document.getElementById('demoCustomerBtn');
    const demoAdminBtn = document.getElementById('demoAdminBtn');

    if (demoCustomerBtn) {
      demoCustomerBtn.addEventListener('click', () => {
        document.getElementById('loginEmail').value = 'customer@novamarket.com';
        document.getElementById('loginPassword').value = 'password123';
        this.login('customer@novamarket.com', 'password123');
      });
    }

    if (demoAdminBtn) {
      demoAdminBtn.addEventListener('click', () => {
        document.getElementById('loginEmail').value = 'admin@novamarket.com';
        document.getElementById('loginPassword').value = 'admin123';
        this.login('admin@novamarket.com', 'admin123');
      });
    }

    // Form Submissions
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        this.login(email, password);
      });
    }

    if (registerForm) {
      registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const address = document.getElementById('regAddress').value;
        const phone = document.getElementById('regPhone').value;

        this.register({ name, email, password, address, phone });
      });
    }

    // Nav Menu buttons
    const navLogoutBtn = document.getElementById('navLogoutBtn');
    const navLoginBtn = document.getElementById('navLoginBtn');

    if (navLogoutBtn) {
      navLogoutBtn.addEventListener('click', () => this.logout());
    }

    if (navLoginBtn) {
      navLoginBtn.addEventListener('click', () => {
        document.getElementById('userDropdown').classList.add('hidden');
        App.openModal('authModal');
      });
    }

    // Profile Settings Form
    const profileForm = document.getElementById('profileUpdateForm');
    if (profileForm) {
      profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('profName').value;
        const address = document.getElementById('profAddress').value;
        const phone = document.getElementById('profPhone').value;
        this.updateProfile({ name, address, phone });
      });
    }
  }
};
