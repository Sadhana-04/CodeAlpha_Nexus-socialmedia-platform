const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const PDFDocument = require('pdfkit');
const { dbAsync, initSchema } = require('./database/db');
const seedDatabase = require('./database/seed');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'novamarket_super_secret_jwt_key_2026';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Authentication Helper & Middleware
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Session expired or invalid token. Please log in again.' });
    }
    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user && req.user.role === 'admin') {
      next();
    } else {
      res.status(403).json({ success: false, message: 'Admin access privileges required.' });
    }
  });
}

// ----------------------------------------------------
// 1. AUTHENTICATION ROUTES
// ----------------------------------------------------

// Register new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, address, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await dbAsync.get('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const result = await dbAsync.run(
      `INSERT INTO users (name, email, password_hash, role, address, phone) VALUES (?, ?, ?, 'customer', ?, ?)`,
      [name.trim(), normalizedEmail, passwordHash, address || '', phone || '']
    );

    const user = {
      id: result.lastID,
      name: name.trim(),
      email: normalizedEmail,
      role: 'customer',
      address: address || '',
      phone: phone || ''
    };

    const token = generateToken(user);
    res.status(201).json({ success: true, message: 'Account created successfully!', user, token });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await dbAsync.get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      address: user.address,
      phone: user.phone
    };

    const token = generateToken(safeUser);
    res.json({ success: true, message: `Welcome back, ${safeUser.name}!`, user: safeUser, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

// Current User Profile
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await dbAsync.get('SELECT id, name, email, role, address, phone, created_at FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user profile.' });
  }
});

// Update Profile
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    await dbAsync.run(
      `UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), address = COALESCE(?, address) WHERE id = ?`,
      [name, phone, address, req.user.id]
    );
    const updated = await dbAsync.get('SELECT id, name, email, role, address, phone FROM users WHERE id = ?', [req.user.id]);
    res.json({ success: true, message: 'Profile updated successfully.', user: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
});

// ----------------------------------------------------
// 2. PRODUCT ROUTES
// ----------------------------------------------------

// Get All Products with search, filtering, and sorting
app.get('/api/products', async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice, sort, featured } = req.query;
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (category && category !== 'All') {
      query += ' AND LOWER(category) = LOWER(?)';
      params.push(category);
    }

    if (search && search.trim() !== '') {
      query += ' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(tags) LIKE ?)';
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, term);
    }

    if (minPrice) {
      query += ' AND price >= ?';
      params.push(Number(minPrice));
    }

    if (maxPrice) {
      query += ' AND price <= ?';
      params.push(Number(maxPrice));
    }

    if (featured === 'true' || featured === '1') {
      query += ' AND featured = 1';
    }

    // Sorting
    switch (sort) {
      case 'price_asc':
        query += ' ORDER BY price ASC';
        break;
      case 'price_desc':
        query += ' ORDER BY price DESC';
        break;
      case 'rating_desc':
        query += ' ORDER BY rating DESC, rating_count DESC';
        break;
      case 'newest':
        query += ' ORDER BY id DESC';
        break;
      case 'popular':
      default:
        query += ' ORDER BY featured DESC, rating_count DESC, id DESC';
        break;
    }

    const products = await dbAsync.all(query, params);
    res.json({ success: true, count: products.length, products });
  } catch (err) {
    console.error('Products fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch products.' });
  }
});

// Get Categories with Counts
app.get('/api/products/categories', async (req, res) => {
  try {
    const rows = await dbAsync.all('SELECT category, COUNT(*) as count FROM products GROUP BY category ORDER BY category ASC');
    const totalCount = await dbAsync.get('SELECT COUNT(*) as total FROM products');
    res.json({
      success: true,
      categories: [{ category: 'All', count: totalCount.total }, ...rows]
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch categories.' });
  }
});

// Get Single Product by ID (with specs and reviews)
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await dbAsync.get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const reviews = await dbAsync.all('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC', [req.params.id]);

    let specs = {};
    if (product.specs_json) {
      try {
        specs = JSON.parse(product.specs_json);
      } catch (e) {
        specs = {};
      }
    }

    // Fetch related products in same category
    const related = await dbAsync.all(
      'SELECT id, title, price, original_price, image_url, rating, category FROM products WHERE category = ? AND id != ? LIMIT 4',
      [product.category, product.id]
    );

    res.json({
      success: true,
      product: { ...product, specs, reviews, related }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch product details.' });
  }
});

// Add Review to Product
app.post('/api/products/:id/reviews', async (req, res) => {
  try {
    const { userName, rating, comment } = req.body;
    const productId = req.params.id;

    if (!userName || !rating || !comment) {
      return res.status(400).json({ success: false, message: 'Name, rating, and comment are required.' });
    }

    const numRating = Math.min(5, Math.max(1, parseInt(rating, 10)));

    await dbAsync.run(
      `INSERT INTO reviews (product_id, user_name, rating, comment) VALUES (?, ?, ?, ?)`,
      [productId, userName.trim(), numRating, comment.trim()]
    );

    // Update aggregate product rating
    const stats = await dbAsync.get(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM reviews WHERE product_id = ?`,
      [productId]
    );

    const newRating = stats.avg_rating ? parseFloat(stats.avg_rating.toFixed(1)) : 5.0;
    const newCount = stats.count || 0;

    await dbAsync.run(
      `UPDATE products SET rating = ?, rating_count = ? WHERE id = ?`,
      [newRating, newCount, productId]
    );

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully!',
      rating: newRating,
      rating_count: newCount
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to add review.' });
  }
});

// Admin: Add New Product
app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const { title, description, price, original_price, category, image_url, stock, featured, tags, specs } = req.body;

    if (!title || !price || !category || !image_url) {
      return res.status(400).json({ success: false, message: 'Title, price, category, and image URL are required.' });
    }

    const specsJson = typeof specs === 'object' ? JSON.stringify(specs) : (specs || '{}');

    const result = await dbAsync.run(
      `INSERT INTO products (title, description, price, original_price, category, image_url, stock, rating, rating_count, featured, tags, specs_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, 5.0, 1, ?, ?, ?)`,
      [title, description || '', price, original_price || price, category, image_url, stock || 10, featured ? 1 : 0, tags || '', specsJson]
    );

    res.status(201).json({ success: true, message: 'Product added successfully!', id: result.lastID });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create product.' });
  }
});

// Admin: Update Product
app.put('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const { title, description, price, original_price, category, image_url, stock, featured } = req.body;

    await dbAsync.run(
      `UPDATE products SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        original_price = COALESCE(?, original_price),
        category = COALESCE(?, category),
        image_url = COALESCE(?, image_url),
        stock = COALESCE(?, stock),
        featured = COALESCE(?, featured)
       WHERE id = ?`,
      [title, description, price, original_price, category, image_url, stock, featured, req.params.id]
    );

    res.json({ success: true, message: 'Product updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update product.' });
  }
});

// Admin: Delete Product
app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    await dbAsync.run('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete product.' });
  }
});

// ----------------------------------------------------
// 3. COUPONS ROUTE
// ----------------------------------------------------

app.post('/api/coupons/validate', async (req, res) => {
  try {
    const { code, subtotal } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide a coupon code.' });
    }

    const coupon = await dbAsync.get(
      'SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1',
      [code.trim()]
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid or expired promo code.' });
    }

    const currentSubtotal = parseFloat(subtotal) || 0;
    if (coupon.min_order && currentSubtotal < coupon.min_order) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount of $${coupon.min_order.toFixed(2)} is required for code ${coupon.code}.`
      });
    }

    let discount = 0;
    if (coupon.discount_percent > 0) {
      discount = (currentSubtotal * coupon.discount_percent) / 100;
    } else if (coupon.discount_amount > 0) {
      discount = Math.min(coupon.discount_amount, currentSubtotal);
    }

    discount = parseFloat(discount.toFixed(2));

    res.json({
      success: true,
      message: `Coupon '${coupon.code}' applied successfully!`,
      code: coupon.code,
      discount,
      description: coupon.description
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to validate coupon.' });
  }
});

// ----------------------------------------------------
// 4. ORDER & CHECKOUT ROUTES
// ----------------------------------------------------

// Create Order (Checkout)
app.post('/api/orders', async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      customerName,
      customerEmail,
      couponCode
    } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    if (!shippingAddress || !customerName || !customerEmail) {
      return res.status(400).json({ success: false, message: 'Shipping address, name, and email are required.' });
    }

    // Optional user authentication
    let userId = null;
    const authHeader = req.headers['authorization'];
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.id;
      } catch (e) {
        // Guest checkout if token is invalid/absent
      }
    }

    // 1. Verify products & stock, calculate subtotal server-side
    let calculatedSubtotal = 0;
    const verifiedItems = [];

    for (const item of items) {
      const product = await dbAsync.get('SELECT * FROM products WHERE id = ?', [item.id]);
      if (!product) {
        return res.status(400).json({ success: false, message: `Product '${item.title || item.id}' is no longer available.` });
      }

      const qty = parseInt(item.quantity, 10) || 1;
      if (product.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} units available for '${product.title}'. Please reduce quantity.`
        });
      }

      const itemSubtotal = product.price * qty;
      calculatedSubtotal += itemSubtotal;

      verifiedItems.push({
        productId: product.id,
        title: product.title,
        image_url: product.image_url,
        price: product.price,
        quantity: qty,
        subtotal: itemSubtotal
      });
    }

    // 2. Calculate discounts, taxes, and shipping
    let discount = 0;
    if (couponCode) {
      const coupon = await dbAsync.get('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) AND is_active = 1', [couponCode.trim()]);
      if (coupon && (!coupon.min_order || calculatedSubtotal >= coupon.min_order)) {
        if (coupon.discount_percent > 0) {
          discount = (calculatedSubtotal * coupon.discount_percent) / 100;
        } else if (coupon.discount_amount > 0) {
          discount = Math.min(coupon.discount_amount, calculatedSubtotal);
        }
      }
    }

    const discountedSubtotal = Math.max(0, calculatedSubtotal - discount);
    const shippingFee = calculatedSubtotal > 75 ? 0 : 9.99; // Free shipping over $75
    const tax = parseFloat((discountedSubtotal * 0.08).toFixed(2)); // 8% standard tax
    const total = parseFloat((discountedSubtotal + shippingFee + tax).toFixed(2));

    const orderNumber = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = `TRK-NV-${Math.floor(10000000 + Math.random() * 90000000)}`;

    // 3. Insert Order
    const orderRes = await dbAsync.run(
      `INSERT INTO orders (order_number, user_id, user_name, user_email, shipping_address, payment_method, subtotal, tax, shipping_fee, discount, total, status, tracking_number)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Processing', ?)`,
      [
        orderNumber,
        userId,
        customerName.trim(),
        customerEmail.trim(),
        typeof shippingAddress === 'object' ? JSON.stringify(shippingAddress) : shippingAddress,
        paymentMethod || 'Credit Card',
        parseFloat(calculatedSubtotal.toFixed(2)),
        tax,
        shippingFee,
        parseFloat(discount.toFixed(2)),
        total,
        trackingNumber
      ]
    );

    const orderId = orderRes.lastID;

    // 4. Insert Order Items & Deduct Stock
    for (const item of verifiedItems) {
      await dbAsync.run(
        `INSERT INTO order_items (order_id, product_id, product_title, product_image, unit_price, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.productId, item.title, item.image_url, item.price, item.quantity, item.subtotal]
      );

      // Decrement product inventory
      await dbAsync.run('UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?', [item.quantity, item.productId]);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: {
        id: orderId,
        orderNumber,
        trackingNumber,
        total,
        subtotal: calculatedSubtotal,
        tax,
        shippingFee,
        discount,
        itemsCount: verifiedItems.length,
        status: 'Processing'
      }
    });
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ success: false, message: 'Failed to process order.' });
  }
});

// Get Current User Orders (Order History)
app.get('/api/orders/my-orders', authenticateToken, async (req, res) => {
  try {
    const orders = await dbAsync.all(
      `SELECT * FROM orders WHERE user_id = ? OR LOWER(user_email) = LOWER(?) ORDER BY id DESC`,
      [req.user.id, req.user.email]
    );

    for (const order of orders) {
      order.items = await dbAsync.all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    }

    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch your orders.' });
  }
});

// Get Order Details by Order ID or Number
app.get('/api/orders/:id', async (req, res) => {
  try {
    const param = req.params.id;
    let order;
    if (isNaN(param)) {
      order = await dbAsync.get('SELECT * FROM orders WHERE order_number = ?', [param]);
    } else {
      order = await dbAsync.get('SELECT * FROM orders WHERE id = ? OR order_number = ?', [param, param]);
    }

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    order.items = await dbAsync.all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch order details.' });
  }
});

// Admin: Get All Orders
app.get('/api/admin/orders', requireAdmin, async (req, res) => {
  try {
    const orders = await dbAsync.all('SELECT * FROM orders ORDER BY id DESC');
    for (const order of orders) {
      order.items = await dbAsync.all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
    }
    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch admin orders.' });
  }
});

// Admin: Update Order Status
app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Choose from: ${validStatuses.join(', ')}` });
    }

    await dbAsync.run('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: `Order status updated to '${status}'.` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
});

// ----------------------------------------------------
// 5. INVOICE PDF GENERATION (Instant Download)
// ----------------------------------------------------

app.get('/api/orders/:id/invoice', async (req, res) => {
  try {
    const param = req.params.id;
    const order = await dbAsync.get('SELECT * FROM orders WHERE id = ? OR order_number = ?', [param, param]);

    if (!order) {
      return res.status(404).send('Order not found.');
    }

    const items = await dbAsync.all('SELECT * FROM order_items WHERE order_id = ?', [order.id]);

    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=Invoice_${order.order_number}.pdf`);
    doc.pipe(res);

    // PDF Header
    doc.fillColor('#1e293b').fontSize(22).text('NovaMarket E-Commerce', { align: 'left' });
    doc.fontSize(10).fillColor('#64748b').text('Official Order Receipt & Tax Invoice', { align: 'left' });
    doc.moveDown(0.5);

    doc.strokeColor('#e2e8f0').lineWidth(1).moveTo(40, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    // Invoice Meta
    const topY = doc.y;
    doc.fontSize(10).fillColor('#1e293b');
    doc.text(`Order Number: ${order.order_number}`, 40, topY, { bold: true });
    doc.text(`Order Date: ${new Date(order.created_at).toLocaleDateString()}`, 40, topY + 15);
    doc.text(`Status: ${order.status}`, 40, topY + 30);
    doc.text(`Tracking ID: ${order.tracking_number || 'N/A'}`, 40, topY + 45);

    doc.text(`Billed To:`, 320, topY, { bold: true });
    doc.text(`${order.user_name}`, 320, topY + 15);
    doc.text(`Email: ${order.user_email}`, 320, topY + 30);
    doc.text(`Payment: ${order.payment_method}`, 320, topY + 45);

    doc.y = topY + 75;
    doc.moveDown(1);

    // Table Header
    const tableTop = doc.y;
    doc.rect(40, tableTop, 510, 22).fill('#f1f5f9');
    doc.fillColor('#0f172a').fontSize(9).font('Helvetica-Bold');
    doc.text('Item Description', 50, tableTop + 6);
    doc.text('Qty', 330, tableTop + 6, { width: 40, align: 'center' });
    doc.text('Unit Price', 380, tableTop + 6, { width: 70, align: 'right' });
    doc.text('Total', 460, tableTop + 6, { width: 80, align: 'right' });

    let currentY = tableTop + 26;
    doc.font('Helvetica').fontSize(9).fillColor('#334155');

    for (const item of items) {
      doc.text(item.product_title, 50, currentY, { width: 270 });
      doc.text(item.quantity.toString(), 330, currentY, { width: 40, align: 'center' });
      doc.text(`$${item.unit_price.toFixed(2)}`, 380, currentY, { width: 70, align: 'right' });
      doc.text(`$${item.subtotal.toFixed(2)}`, 460, currentY, { width: 80, align: 'right' });

      currentY += 22;
      doc.strokeColor('#f1f5f9').lineWidth(0.5).moveTo(40, currentY - 4).lineTo(550, currentY - 4).stroke();
    }

    doc.moveDown(2);
    const summaryY = currentY + 10;

    // Totals Breakdown
    doc.fontSize(9).fillColor('#475569');
    doc.text(`Subtotal:`, 350, summaryY, { width: 100, align: 'right' });
    doc.text(`$${order.subtotal.toFixed(2)}`, 460, summaryY, { width: 80, align: 'right' });

    if (order.discount > 0) {
      doc.text(`Discount:`, 350, summaryY + 16, { width: 100, align: 'right' });
      doc.text(`-$${order.discount.toFixed(2)}`, 460, summaryY + 16, { width: 80, align: 'right' });
    }

    doc.text(`Estimated Tax (8%):`, 350, summaryY + 32, { width: 100, align: 'right' });
    doc.text(`$${order.tax.toFixed(2)}`, 460, summaryY + 32, { width: 80, align: 'right' });

    doc.text(`Shipping Fee:`, 350, summaryY + 48, { width: 100, align: 'right' });
    doc.text(order.shipping_fee === 0 ? 'FREE' : `$${order.shipping_fee.toFixed(2)}`, 460, summaryY + 48, { width: 80, align: 'right' });

    doc.rect(340, summaryY + 68, 210, 24).fill('#0284c7');
    doc.fillColor('#ffffff').fontSize(11).font('Helvetica-Bold');
    doc.text('Grand Total:', 350, summaryY + 74, { width: 100, align: 'left' });
    doc.text(`$${order.total.toFixed(2)}`, 450, summaryY + 74, { width: 90, align: 'right' });

    // Footer
    doc.fillColor('#94a3b8').fontSize(8).font('Helvetica');
    doc.text('Thank you for shopping with NovaMarket! For any inquiries, contact support@novamarket.com', 40, 750, { align: 'center', width: 510 });

    doc.end();
  } catch (err) {
    console.error('Invoice error:', err);
    res.status(500).send('Failed to generate invoice PDF.');
  }
});

// ----------------------------------------------------
// 6. HEALTH & SEED ROUTE
// ----------------------------------------------------

app.get('/api/health', async (req, res) => {
  try {
    const userCount = await dbAsync.get('SELECT COUNT(*) as c FROM users');
    const prodCount = await dbAsync.get('SELECT COUNT(*) as c FROM products');
    const orderCount = await dbAsync.get('SELECT COUNT(*) as c FROM orders');
    res.json({
      status: 'healthy',
      database: 'connected (SQLite)',
      counts: {
        users: userCount.c,
        products: prodCount.c,
        orders: orderCount.c
      },
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Start Server and Initialize DB
async function startServer() {
  await initSchema();
  await seedDatabase();

  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  🚀 NovaMarket E-Commerce Server is running!`);
    console.log(`  🌐 Store URL: http://localhost:${PORT}`);
    console.log(`  📦 Health API: http://localhost:${PORT}/api/health`);
    console.log(`====================================================`);
  });
}

startServer();
