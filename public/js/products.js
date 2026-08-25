/**
 * NovaMarket Product Catalog & Details Module
 */

const Products = {
  products: [],
  currentCategory: 'All',
  searchQuery: '',
  sortOption: 'popular',
  maxPrice: 300,
  activeDetailProductId: null,

  init() {
    this.bindEvents();
    this.fetchProducts();
  },

  async fetchProducts() {
    const grid = document.getElementById('productGrid');
    const noProducts = document.getElementById('noProductsState');
    const countLabel = document.getElementById('productCountLabel');

    if (grid) {
      grid.innerHTML = Array(6).fill(0).map(() => `
        <div class="product-card" style="opacity: 0.5;">
          <div class="product-card-media" style="background: var(--bg-tertiary);"></div>
          <div class="product-card-body">
            <div style="height: 16px; background: var(--bg-tertiary); margin-bottom: 8px; border-radius: 4px;"></div>
            <div style="height: 20px; background: var(--bg-tertiary); width: 80%; border-radius: 4px;"></div>
          </div>
        </div>
      `).join('');
    }

    try {
      const params = new URLSearchParams();
      if (this.currentCategory && this.currentCategory !== 'All') params.append('category', this.currentCategory);
      if (this.searchQuery) params.append('search', this.searchQuery);
      if (this.maxPrice) params.append('maxPrice', this.maxPrice);
      if (this.sortOption) params.append('sort', this.sortOption);

      const res = await API.get(`/api/products?${params.toString()}`);
      if (res.success) {
        this.products = res.products;
        this.renderGrid();
        if (countLabel) {
          countLabel.textContent = `Showing ${res.products.length} item${res.products.length === 1 ? '' : 's'}`;
        }
      }
    } catch (err) {
      if (grid) grid.innerHTML = '<p class="text-danger text-center">Failed to load products. Please check if the server is running.</p>';
      App.showToast('Failed to load products', 'error');
    }
  },

  renderGrid() {
    const grid = document.getElementById('productGrid');
    const noProducts = document.getElementById('noProductsState');
    if (!grid) return;

    if (this.products.length === 0) {
      grid.classList.add('hidden');
      if (noProducts) noProducts.classList.remove('hidden');
      return;
    }

    grid.classList.remove('hidden');
    if (noProducts) noProducts.classList.add('hidden');

    grid.innerHTML = this.products.map(p => {
      const hasDiscount = p.original_price && p.original_price > p.price;
      const discountPercent = hasDiscount ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
      const starsHtml = this.generateStars(p.rating);

      return `
        <div class="product-card" data-id="${p.id}">
          <div class="product-card-media">
            <img src="${p.image_url}" alt="${p.title}" class="product-card-img" loading="lazy">
            ${hasDiscount ? `<span class="product-discount-badge">-${discountPercent}%</span>` : ''}
            <span class="product-category-badge">${p.category}</span>
            <button class="quick-view-overlay-btn" onclick="Products.openDetail(${p.id})" title="Quick View">
              <i class="fa-solid fa-eye"></i>
            </button>
          </div>
          <div class="product-card-body">
            <div class="product-card-rating">
              <span class="stars">${starsHtml}</span>
              <span class="rating-count">(${p.rating_count || 0})</span>
            </div>
            <h3 class="product-card-title" onclick="Products.openDetail(${p.id})">${p.title}</h3>
            <p class="product-card-desc">${p.description}</p>
            <div class="product-card-footer">
              <div class="product-price-box">
                <span class="current-price">$${p.price.toFixed(2)}</span>
                ${hasDiscount ? `<span class="original-price">$${p.original_price.toFixed(2)}</span>` : ''}
              </div>
              <button class="btn-add-cart" onclick="Products.handleAddToCart(${p.id})">
                <i class="fa-solid fa-plus"></i> Add
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  },

  generateStars(rating) {
    const fullStars = Math.floor(rating || 5);
    const halfStar = (rating % 1) >= 0.4 ? 1 : 0;
    const emptyStars = 5 - fullStars - halfStar;

    let html = '';
    for (let i = 0; i < fullStars; i++) html += '<i class="fa-solid fa-star"></i>';
    if (halfStar) html += '<i class="fa-solid fa-star-half-stroke"></i>';
    for (let i = 0; i < emptyStars; i++) html += '<i class="fa-regular fa-star"></i>';
    return html;
  },

  handleAddToCart(productId) {
    const product = this.products.find(p => p.id === productId);
    if (product) {
      Cart.addItem(product, 1);
    }
  },

  async openDetail(productId) {
    this.activeDetailProductId = productId;
    const modal = document.getElementById('productDetailModal');
    const content = document.getElementById('productDetailContent');

    if (content) {
      content.innerHTML = '<div style="padding: 40px; text-align: center;"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><p style="margin-top: 10px;">Loading product details...</p></div>';
    }
    App.openModal('productDetailModal');

    try {
      const res = await API.get(`/api/products/${productId}`);
      if (res.success && res.product) {
        const p = res.product;
        const starsHtml = this.generateStars(p.rating);
        const hasDiscount = p.original_price && p.original_price > p.price;

        let specsHtml = '';
        if (p.specs && Object.keys(p.specs).length > 0) {
          specsHtml = `
            <table class="detail-specs-table">
              <tbody>
                ${Object.entries(p.specs).map(([key, val]) => `
                  <tr>
                    <td>${key}</td>
                    <td>${val}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
        }

        let reviewsHtml = '';
        if (p.reviews && p.reviews.length > 0) {
          reviewsHtml = p.reviews.map(r => `
            <div class="review-item">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <strong>${r.user_name}</strong>
                <span class="stars" style="font-size: 0.75rem;">${this.generateStars(r.rating)}</span>
              </div>
              <p style="color: var(--text-secondary);">${r.comment}</p>
            </div>
          `).join('');
        } else {
          reviewsHtml = '<p class="text-muted" style="font-size: 0.85rem;">No customer reviews yet. Be the first to review!</p>';
        }

        content.innerHTML = `
          <div class="detail-gallery">
            <img src="${p.image_url}" alt="${p.title}">
          </div>
          <div class="detail-info">
            <span class="badge badge-primary" style="margin-bottom: 8px;">${p.category}</span>
            <h2>${p.title}</h2>
            <div class="product-card-rating" style="margin-bottom: 14px;">
              <span class="stars">${starsHtml}</span>
              <strong>${p.rating} / 5.0</strong>
              <span class="rating-count">(${p.rating_count} verified reviews)</span>
            </div>

            <div class="product-price-box" style="margin-bottom: 16px;">
              <span class="current-price" style="font-size: 1.8rem;">$${p.price.toFixed(2)}</span>
              ${hasDiscount ? `<span class="original-price" style="font-size: 1.2rem;">$${p.original_price.toFixed(2)}</span>` : ''}
              <span class="badge badge-success" style="margin-left: 8px;">In Stock (${p.stock} units)</span>
            </div>

            <p style="color: var(--text-secondary); line-height: 1.6; margin-bottom: 16px;">${p.description}</p>

            <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 24px;">
              <div style="display: flex; align-items: center; border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden;">
                <button class="qty-btn" style="width: 36px; height: 42px;" onclick="Products.detailQtyChange(-1)">-</button>
                <input type="number" id="detailQtyInput" value="1" min="1" max="${p.stock}" style="width: 50px; text-align: center; border: none; font-weight: 700; background: transparent;">
                <button class="qty-btn" style="width: 36px; height: 42px;" onclick="Products.detailQtyChange(1)">+</button>
              </div>
              <button class="btn btn-primary btn-lg" style="flex: 1;" onclick="Products.addDetailToCart(${p.id})">
                <i class="fa-solid fa-cart-plus"></i> Add to Cart
              </button>
            </div>

            <h4 style="font-size: 1.05rem; font-weight: 700; margin-bottom: 8px;">Key Specifications</h4>
            ${specsHtml}

            <!-- Reviews Section -->
            <div class="reviews-section">
              <h4 style="font-size: 1.05rem; font-weight: 700; margin-bottom: 12px;">Customer Feedback</h4>
              <div id="productReviewsContainer">${reviewsHtml}</div>

              <!-- Submit Review Form -->
              <form id="submitReviewForm" style="margin-top: 16px; background: var(--bg-secondary); padding: 14px; border-radius: var(--radius-md);" onsubmit="Products.handleReviewSubmit(event, ${p.id})">
                <h5 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 8px;">Write a Review</h5>
                <div class="form-row">
                  <div class="form-group">
                    <input type="text" id="revName" placeholder="Your Name" required value="${Auth.currentUser ? Auth.currentUser.name : ''}">
                  </div>
                  <div class="form-group">
                    <select id="revRating">
                      <option value="5">⭐⭐⭐⭐⭐ (5 Stars)</option>
                      <option value="4">⭐⭐⭐⭐ (4 Stars)</option>
                      <option value="3">⭐⭐⭐ (3 Stars)</option>
                      <option value="2">⭐⭐ (2 Stars)</option>
                      <option value="1">⭐ (1 Star)</option>
                    </select>
                  </div>
                </div>
                <div class="form-group">
                  <textarea id="revComment" rows="2" placeholder="Share your experience with this product..." required></textarea>
                </div>
                <button type="submit" class="btn btn-sm btn-primary">Post Review</button>
              </form>
            </div>
          </div>
        `;
      }
    } catch (err) {
      App.showToast('Failed to load product details.', 'error');
    }
  },

  detailQtyChange(delta) {
    const input = document.getElementById('detailQtyInput');
    if (!input) return;
    let val = parseInt(input.value, 10) || 1;
    val = Math.max(1, val + delta);
    input.value = val;
  },

  addDetailToCart(productId) {
    const input = document.getElementById('detailQtyInput');
    const qty = input ? parseInt(input.value, 10) || 1 : 1;
    const product = this.products.find(p => p.id === productId);
    if (product) {
      Cart.addItem(product, qty);
      App.closeModal('productDetailModal');
      App.openCartDrawer();
    }
  },

  async handleReviewSubmit(e, productId) {
    e.preventDefault();
    const name = document.getElementById('revName').value;
    const rating = document.getElementById('revRating').value;
    const comment = document.getElementById('revComment').value;

    try {
      const res = await API.post(`/api/products/${productId}/reviews`, {
        userName: name,
        rating,
        comment
      });

      if (res.success) {
        App.showToast(res.message, 'success');
        this.openDetail(productId);
        this.fetchProducts(); // Refresh catalog rating
      }
    } catch (err) {
      App.showToast(err.message, 'error');
    }
  },

  bindEvents() {
    // Category pills
    const pillContainer = document.getElementById('categoryPills');
    if (pillContainer) {
      pillContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;

        pillContainer.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        this.currentCategory = btn.dataset.category;
        const heading = document.getElementById('catalogHeading');
        if (heading) {
          heading.textContent = this.currentCategory === 'All' ? 'All Products' : `${this.currentCategory} Collection`;
        }

        const headerCatSelect = document.getElementById('headerCategorySelect');
        if (headerCatSelect) headerCatSelect.value = this.currentCategory;

        this.fetchProducts();
      });
    }

    // Header category select sync
    const headerCategorySelect = document.getElementById('headerCategorySelect');
    if (headerCategorySelect) {
      headerCategorySelect.addEventListener('change', (e) => {
        this.currentCategory = e.target.value;
        const pills = document.querySelectorAll('.pill-btn');
        pills.forEach(p => {
          if (p.dataset.category === this.currentCategory) p.classList.add('active');
          else p.classList.remove('active');
        });
        this.fetchProducts();
      });
    }

    // Live search input & suggestions
    const searchInput = document.getElementById('globalSearchInput');
    const searchBtn = document.getElementById('searchBtn');
    const suggestionsBox = document.getElementById('searchSuggestions');

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const term = e.target.value.trim();
        this.searchQuery = term;

        if (term.length >= 2) {
          const matches = this.products.filter(p =>
            p.title.toLowerCase().includes(term.toLowerCase()) ||
            p.category.toLowerCase().includes(term.toLowerCase())
          ).slice(0, 5);

          if (matches.length > 0 && suggestionsBox) {
            suggestionsBox.classList.remove('hidden');
            suggestionsBox.innerHTML = matches.map(m => `
              <div class="suggestion-item" onclick="Products.openDetail(${m.id}); document.getElementById('searchSuggestions').classList.add('hidden');">
                <img src="${m.image_url}" alt="${m.title}" class="suggestion-thumb">
                <div class="suggestion-info">
                  <strong>${m.title}</strong>
                  <small>$${m.price.toFixed(2)} • ${m.category}</small>
                </div>
              </div>
            `).join('');
          } else if (suggestionsBox) {
            suggestionsBox.classList.add('hidden');
          }
        } else if (suggestionsBox) {
          suggestionsBox.classList.add('hidden');
        }

        // Debounce search fetch
        clearTimeout(this.searchDebounce);
        this.searchDebounce = setTimeout(() => {
          this.fetchProducts();
        }, 300);
      });

      if (searchBtn) {
        searchBtn.addEventListener('click', () => {
          this.searchQuery = searchInput.value.trim();
          this.fetchProducts();
          if (suggestionsBox) suggestionsBox.classList.add('hidden');
        });
      }
    }

    // Price range slider
    const priceRange = document.getElementById('priceRangeInput');
    const priceLabel = document.getElementById('priceRangeValue');
    if (priceRange && priceLabel) {
      priceRange.addEventListener('input', (e) => {
        this.maxPrice = e.target.value;
        priceLabel.textContent = `$${this.maxPrice}`;
        clearTimeout(this.priceDebounce);
        this.priceDebounce = setTimeout(() => {
          this.fetchProducts();
        }, 200);
      });
    }

    // Sort selector
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.sortOption = e.target.value;
        this.fetchProducts();
      });
    }

    // Reset filters
    const resetBtn = document.getElementById('resetFiltersBtn');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    const handleReset = () => {
      this.currentCategory = 'All';
      this.searchQuery = '';
      this.maxPrice = 300;
      this.sortOption = 'popular';

      if (searchInput) searchInput.value = '';
      if (priceRange) priceRange.value = 300;
      if (priceLabel) priceLabel.textContent = '$300';
      if (sortSelect) sortSelect.value = 'popular';

      document.querySelectorAll('.pill-btn').forEach(p => {
        if (p.dataset.category === 'All') p.classList.add('active');
        else p.classList.remove('active');
      });

      this.fetchProducts();
    };

    if (resetBtn) resetBtn.addEventListener('click', handleReset);
    if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', handleReset);

    // Hero deals button
    const exploreDealsBtn = document.getElementById('exploreDealsBtn');
    if (exploreDealsBtn) {
      exploreDealsBtn.addEventListener('click', () => {
        if (sortSelect) sortSelect.value = 'price_asc';
        this.sortOption = 'price_asc';
        this.fetchProducts();
        document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Footer category links
    document.querySelectorAll('.footer-cat-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.dataset.category;
        this.currentCategory = cat;
        document.querySelectorAll('.pill-btn').forEach(p => {
          if (p.dataset.category === cat) p.classList.add('active');
          else p.classList.remove('active');
        });
        this.fetchProducts();
        document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
      });
    });
  }
};
