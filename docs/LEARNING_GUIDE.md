# NovaMarket Full-Stack E-Commerce Learning Guide

Welcome to the **NovaMarket Full-Stack E-Commerce** educational guide! This documentation is designed to help you understand every aspect of this project from the ground up, whether you are preparing for job interviews, showcasing your portfolio, or seeking letters of recommendation.

---

## 1. System Architecture Overview

```
+-------------------------------------------------------------+
|               BROWSER FRONTEND (HTML5/CSS3/JS)              |
|  [Product Grid]  <-->  [Cart Drawer]  <-->  [Checkout Form] |
+-------------------------------------------------------------+
                              |  ^ (REST APIs via fetch)
                              v  |
+-------------------------------------------------------------+
|                 EXPRESS.JS BACKEND SERVER                   |
|  * Auth Middleware (JWT)     * Order Stock Deductor         |
|  * Product Query Engine      * PDFKit Invoice Generator     |
+-------------------------------------------------------------+
                              |  ^
                              v  | (SQL Queries)
+-------------------------------------------------------------+
|             SQLITE RELATIONAL DATABASE (ecommerce.db)       |
|  [users]      [products]      [orders]      [order_items]   |
+-------------------------------------------------------------+
```

### Architecture Pillars:
1. **Separation of Concerns**: The frontend handles presentation and user interaction, while the backend handles business rules, stock validation, and secure authentication.
2. **Stateless API Design**: The backend does not store server sessions in memory; it validates JWT tokens sent in HTTP headers.
3. **Database Integrity**: SQLite handles relational data with foreign key constraints, ensuring orders and line items remain consistent.

---

## 2. Database Schema Design (SQLite)

The database consists of 5 relational tables:

| Table | Purpose | Key Columns |
|---|---|---|
| `users` | User accounts and credentials | `id`, `name`, `email`, `password_hash`, `role`, `address`, `phone` |
| `products` | Catalog items | `id`, `title`, `description`, `price`, `original_price`, `stock`, `rating`, `category` |
| `orders` | Customer purchases | `id`, `order_number`, `user_id`, `subtotal`, `tax`, `shipping_fee`, `discount`, `total`, `status` |
| `order_items` | Individual items inside an order | `id`, `order_id`, `product_id`, `product_title`, `unit_price`, `quantity`, `subtotal` |
| `reviews` | Customer product ratings | `id`, `product_id`, `user_name`, `rating` (1-5), `comment` |
| `coupons` | Marketing discount codes | `code`, `discount_percent`, `discount_amount`, `min_order`, `is_active` |

---

## 3. Backend REST APIs

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new customer account | No |
| `POST` | `/api/auth/login` | Login and receive JWT token | No |
| `GET` | `/api/auth/me` | Get logged-in user profile | Yes (JWT) |
| `PUT` | `/api/auth/profile` | Update profile information | Yes (JWT) |
| `GET` | `/api/products` | Query products (search, filter, sort) | No |
| `GET` | `/api/products/:id` | Get product details, specs, and reviews | No |
| `POST` | `/api/products/:id/reviews` | Submit a review | No |
| `POST` | `/api/coupons/validate` | Validate promo code | No |
| `POST` | `/api/orders` | Place order & deduct inventory | Optional |
| `GET` | `/api/orders/my-orders` | Get user order history | Yes (JWT) |
| `GET` | `/api/orders/:id/invoice` | Download official PDF invoice | No |
| `GET` | `/api/admin/orders` | View all customer orders | Yes (Admin) |
| `PATCH` | `/api/admin/orders/:id/status` | Update order delivery status | Yes (Admin) |

---

## 4. Frontend Modules Explained

- **`api.js`**: Reusable Fetch wrapper that automatically attaches the `Authorization: Bearer <token>` header.
- **`auth.js`**: Manages login/signup modal, 1-click demo login buttons, and profile synchronization.
- **`cart.js`**: LocalStorage-persisted cart state with item increment/decrement, free shipping progress bar, and coupon calculation.
- **`products.js`**: Live search with autocomplete, category pills filtering, price slider, and product detail modal.
- **`checkout.js`**: 3-step checkout wizard (1. Shipping -> 2. Payment -> 3. Review) and order submission.
- **`app.js`**: Central controller managing theme toggle (Dark/Light mode), modals, toasts, dashboard, and admin tools.

---

## 5. Interview Questions & Key Concepts

### Q1: Why use Bcrypt for password hashing?
> **Answer:** Bcrypt uses an adaptive salt-hashing algorithm with an adjustable work factor (cost). This makes brute-force and rainbow table attacks computationally impractical.

### Q2: Why is price and total calculation done on the server during checkout?
> **Answer:** Never trust the client. A malicious user could edit JavaScript variables in the browser to send an order with `$0.01` total. The server queries the database for actual product prices, verifies coupon rules, calculates taxes, and deducts inventory securely.

### Q3: How does the PDF invoice generator work?
> **Answer:** When a user visits `/api/orders/:id/invoice`, Express uses `PDFKit` to dynamically construct vector graphics, text, and tables into a PDF stream directly piped to the HTTP response (`res.setHeader('Content-Type', 'application/pdf')`).

---

## 6. How to Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Seed database
npm run seed

# 3. Start server
npm start

# 4. Generate fresh PDF guide anytime
npm run pdf-guide
```
Store URL: `http://localhost:3000`
Demo Customer: `customer@novamarket.com` / `password123`
Demo Admin: `admin@novamarket.com` / `admin123`
