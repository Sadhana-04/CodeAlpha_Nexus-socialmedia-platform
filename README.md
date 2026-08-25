# 🛍️ NovaMarket — Modern Full-Stack E-Commerce Platform

A complete, beginner-accessible, and portfolio-ready Full-Stack E-Commerce web application built with **Express.js**, **SQLite**, **HTML5**, **CSS3**, and **Vanilla JavaScript**.

---

## ✨ Features

- 🛒 **Storefront & Product Catalog**: Live search with autocomplete suggestions, category filtering pills, dynamic price slider, and sorting.
- 🔍 **Interactive Product Details**: Modal view with specs table, rating breakdown, stock status, and customer reviews.
- 🛍️ **Smart Shopping Cart Drawer**: Instant quantity updates, persistent `localStorage` sync, Free Shipping progress bar ($75+ threshold), and discount coupon system (`WELCOME10`, `NOVA20`, `FREESHIP`).
- 🔐 **User Authentication**: Secure registration and login with `bcryptjs` password hashing and `jsonwebtoken` (JWT). Includes **1-Click Demo Accounts** for easy recruiter testing.
- 💳 **Multi-Step Checkout & Order Processing**: 3-step wizard (Shipping Info -> Payment Simulation -> Order Review) with server-side inventory verification and deduction.
- 📄 **Instant PDF Tax Invoices**: Automated invoice generator using `PDFKit` streaming receipts with breakdown of items, discounts, taxes, and tracking IDs.
- 📦 **User Dashboard & Order History**: Live order tracking timeline ("Processing", "Shipped", "Delivered") and profile manager.
- 🛡️ **Store Admin Dashboard**: Add new products to the catalog and update customer order shipment statuses.
- 🌓 **Theme Switcher**: Instant Dark & Light mode toggle with persistent preference.
- 📘 **Automated PDF Learning Guide**: Comes with a generated comprehensive PDF guide for freshers.

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, Modern CSS3 (Variables, Flexbox, Grid, Glassmorphism), Vanilla JavaScript (ES6+ Modules)
- **Backend**: Node.js, Express.js (REST API, JWT middleware)
- **Database**: SQLite3 with auto-migrating relational schema
- **Security**: Bcrypt password salt-hashing, JWT authentication
- **Document Engine**: PDFKit

---

## 🚀 Quick Start Guide

### 1. Install Dependencies
```bash
npm install
```

### 2. Seed Database with Sample Products & Demo Accounts
```bash
npm run seed
```

### 3. Start the Server
```bash
npm start
```

Open your browser and visit: **`http://localhost:3000`**

---

## 🔑 Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| **Demo Customer** | `customer@novamarket.com` | `password123` |
| **Store Admin** | `admin@novamarket.com` | `admin123` |

---

## 🏷️ Active Promo Codes

- `WELCOME10` — 10% off entire order
- `NOVA20` — 20% off on orders over $100
- `FREESHIP` — $15 instant discount (Free Express Shipping)
- `FESTIVE50` — $50 off on orders over $250

---

## 📄 Learning & Documentation

- **PDF Learning Guide**: [docs/FullStack_Ecommerce_Development_Guide.pdf](docs/FullStack_Ecommerce_Development_Guide.pdf)
- **Detailed Markdown Guide**: [docs/LEARNING_GUIDE.md](docs/LEARNING_GUIDE.md)
- **To recompile the PDF guide anytime**:
```bash
npm run pdf-guide
```
