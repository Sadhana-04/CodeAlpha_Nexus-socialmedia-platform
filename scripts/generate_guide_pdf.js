const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const docsDir = path.join(__dirname, '..', 'docs');
if (!fs.existsSync(docsDir)) {
  fs.mkdirSync(docsDir, { recursive: true });
}

const pdfPath = path.join(docsDir, 'FullStack_Ecommerce_Development_Guide.pdf');
const doc = new PDFDocument({
  margin: 50,
  size: 'A4',
  bufferPages: true
});

const stream = fs.createWriteStream(pdfPath);
doc.pipe(stream);

// Styling Colors
const PRIMARY = '#2563eb';
const SECONDARY = '#0f172a';
const MUTED = '#64748b';
const ACCENT = '#f59e0b';
const BG_CODE = '#f1f5f9';
const BORDER = '#e2e8f0';

function drawHeader(title) {
  doc.fontSize(16).fillColor(PRIMARY).font('Helvetica-Bold').text(title);
  doc.moveDown(0.2);
  doc.strokeColor(PRIMARY).lineWidth(2).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(0.8);
}

function drawSubheading(text) {
  doc.moveDown(0.4);
  doc.fontSize(12).fillColor(SECONDARY).font('Helvetica-Bold').text(text);
  doc.moveDown(0.3);
}

function drawParagraph(text) {
  doc.fontSize(9.5).fillColor('#334155').font('Helvetica').lineGap(3).text(text);
  doc.moveDown(0.5);
}

function drawBullet(title, desc) {
  doc.fontSize(9.5).font('Helvetica-Bold').fillColor(PRIMARY).text('• ' + title + ': ', { continued: true });
  doc.font('Helvetica').fillColor('#334155').text(desc);
  doc.moveDown(0.3);
}

function drawCodeBox(code) {
  const y = doc.y;
  const height = code.split('\n').length * 12 + 14;
  doc.rect(50, y, 495, height).fill(BG_CODE);
  doc.rect(50, y, 495, height).stroke(BORDER);
  doc.font('Courier').fontSize(8.5).fillColor('#0f172a').text(code, 60, y + 8, { width: 475 });
  doc.y = y + height + 10;
  doc.font('Helvetica');
}

// -------------------------------------------------------------
// COVER PAGE / TITLE
// -------------------------------------------------------------
doc.rect(0, 0, 595, 20).fill(PRIMARY);
doc.moveDown(3);

doc.fontSize(26).fillColor(PRIMARY).font('Helvetica-Bold').text('NovaMarket Full-Stack E-Commerce', { align: 'center' });
doc.moveDown(0.3);
doc.fontSize(14).fillColor(SECONDARY).font('Helvetica-Bold').text('A Comprehensive Beginner-to-Pro Development & Learning Guide', { align: 'center' });
doc.moveDown(0.5);
doc.fontSize(10).fillColor(MUTED).font('Helvetica').text('Designed for Freshers, Portfolios, Technical Interviews & Letters of Recommendation', { align: 'center' });
doc.moveDown(1.5);

doc.rect(50, doc.y, 495, 1).fill(BORDER);
doc.moveDown(1.5);

// Executive Summary Box
const boxY = doc.y;
doc.rect(50, boxY, 495, 110).fill('#eff6ff');
doc.rect(50, boxY, 495, 110).stroke('#bfdbfe');
doc.font('Helvetica-Bold').fontSize(11).fillColor(PRIMARY).text('📘 Project Overview & Learning Objectives', 65, boxY + 12);
doc.font('Helvetica').fontSize(9).fillColor('#1e3a8a').text(
  'This guide walks you step-by-step through how this Full-Stack E-Commerce platform was built from scratch. ' +
  'By studying this guide, you will master the foundational pillars of web engineering: Client-Server Architecture, ' +
  'Relational Database Modeling with SQLite, RESTful API design with Express.js, Secure JWT Authentication, ' +
  'Dynamic DOM manipulation with Vanilla JavaScript, and Server-Side Document Generation with PDFKit.',
  65, boxY + 30, { width: 465, lineGap: 3 }
);

doc.y = boxY + 125;
doc.moveDown(1);

// Tech Stack Table
drawSubheading('Technology Stack Breakdown:');
const techList = [
  ['Frontend Layer', 'HTML5 Semantic Markup, CSS3 Design System (Light/Dark themes), Vanilla JS ES6+'],
  ['Backend Framework', 'Node.js runtime with Express.js (REST API, routing, error handling middleware)'],
  ['Database & Storage', 'SQLite3 relational database (Foreign Keys, automatic schema migrations)'],
  ['Authentication & Security', 'Bcrypt.js password salt-hashing, JSON Web Tokens (JWT), Role-Based Access'],
  ['Document Engine', 'PDFKit for real-time tax invoice generation & learning guide compilation']
];

techList.forEach(([layer, desc]) => {
  drawBullet(layer, desc);
});

doc.addPage();

// -------------------------------------------------------------
// CHAPTER 1: SYSTEM ARCHITECTURE
// -------------------------------------------------------------
drawHeader('Chapter 1: Full-Stack Client-Server Architecture');

drawParagraph(
  'Modern full-stack applications operate on a decoupled Client-Server model. ' +
  'The Frontend (Browser) is responsible for the user interface, interaction states, and sending asynchronous HTTP requests. ' +
  'The Backend (Server) acts as the trusted authority that validates business logic, performs secure transactions, and manages the Database.'
);

drawSubheading('1.1 The Request-Response Cycle');
drawBullet('1. Client Action', 'A user clicks "Add to Cart" or "Complete Order". JavaScript intercepts the event.');
drawBullet('2. Asynchronous Fetch', 'Vanilla JS uses the native fetch() API with JSON payload and Authorization Bearer header.');
drawBullet('3. Express Middleware', 'The server receives the request, parses JSON body, checks JWT signature, and validates inputs.');
drawBullet('4. Database Transaction', 'The server queries SQLite, verifies product stock, deducts inventory, and records order records.');
drawBullet('5. Response & UI Sync', 'Express returns a 200/201 JSON response; Frontend updates DOM and notifies user with floating toasts.');

drawSubheading('1.2 High-Level Architecture Flowchart');
drawCodeBox(
`+-------------------------------------------------------------+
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
+-------------------------------------------------------------+`
);

doc.addPage();

// -------------------------------------------------------------
// CHAPTER 2: DATABASE DESIGN
// -------------------------------------------------------------
drawHeader('Chapter 2: Relational Database Schema Design');

drawParagraph(
  'A solid e-commerce platform relies on normalized relational data to maintain data integrity, prevent duplicate records, and support transaction histories.'
);

drawSubheading('2.1 Key Relational Tables:');
drawBullet('users table', 'Stores user credentials, bcrypt hashed passwords, roles (customer/admin), and default addresses.');
drawBullet('products table', 'Stores catalog items with titles, pricing, original list price, stock count, categories, ratings, and JSON specifications.');
drawBullet('orders table', 'Stores financial order metadata, customer billing/shipping details, payment method, tax, discount, and status.');
drawBullet('order_items table', 'Relational line items linked to parent orders (1-to-many relationship) with product snapshot prices at time of purchase.');
drawBullet('coupons & reviews', 'Supports marketing promo codes (percentage/flat discounts) and verified user rating comments.');

drawSubheading('2.2 Database Schema Definition (SQL)');
drawCodeBox(
`CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'customer',
  address TEXT,
  phone TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT UNIQUE NOT NULL,
  user_id INTEGER,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  subtotal REAL NOT NULL,
  tax REAL NOT NULL,
  shipping_fee REAL NOT NULL,
  discount REAL DEFAULT 0,
  total REAL NOT NULL,
  status TEXT DEFAULT 'Processing',
  tracking_number TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);`
);

doc.addPage();

// -------------------------------------------------------------
// CHAPTER 3: BACKEND & SECURITY
// -------------------------------------------------------------
drawHeader('Chapter 3: Backend REST APIs & Security Architecture');

drawParagraph(
  'The backend server is implemented using Express.js. Security is enforced at every layer to ensure zero exposure of plain-text passwords and prevent unauthorized order manipulation.'
);

drawSubheading('3.1 Password Security with Bcrypt');
drawParagraph(
  'Passwords are never stored in plain text. When a user registers, we generate a cryptographic salt using bcrypt.genSalt(10) and compute an irreversible hash. When logging in, bcrypt.compare() validates the password against the stored hash.'
);

drawSubheading('3.2 Stateless Authentication with JWT (JSON Web Tokens)');
drawParagraph(
  'Upon successful authentication, the server signs a JWT payload containing user ID, email, and role using a secret key. The client includes this token in the Authorization: Bearer <token> header for protected routes.'
);

drawCodeBox(
`// Express JWT Middleware Protection Example
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Authentication required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Session expired' });
    req.user = user;
    next();
  });
}`
);

drawSubheading('3.3 Core REST API Endpoints');
drawBullet('POST /api/auth/register', 'Validates input, hashes password, saves user, returns JWT token.');
drawBullet('POST /api/auth/login', 'Verifies user email & password, returns JWT token and user profile.');
drawBullet('GET /api/products', 'Returns filtered product catalog with search, category, price range, and sorting.');
drawBullet('POST /api/orders', 'Validates cart items, verifies stock in DB, deducts stock, and creates order.');
drawBullet('GET /api/orders/:id/invoice', 'Streams a dynamically generated PDF tax invoice to the user browser.');

doc.addPage();

// -------------------------------------------------------------
// CHAPTER 4: FRONTEND & STATE MANAGEMENT
// -------------------------------------------------------------
drawHeader('Chapter 4: Frontend Development & State Management');

drawParagraph(
  'Rather than relying on heavy frontend frameworks, this project is built using semantic HTML5, pure CSS3, and Modular Vanilla JavaScript. ' +
  'This demonstrates strong fundamental mastery of the DOM, browser storage, and event handling.'
);

drawSubheading('4.1 Modular JavaScript Structure');
drawBullet('api.js', 'Centralized HTTP client with automatic header injection and error normalization.');
drawBullet('auth.js', 'User state manager that handles login/signup, localStorage tokens, and quick demo fill.');
drawBullet('cart.js', 'State container for shopping cart items with quantity math, coupon validation, and persistence.');
drawBullet('products.js', 'Controls catalog rendering, live search suggestions, price slider, and review submissions.');
drawBullet('checkout.js', 'Multi-step wizard (Shipping -> Payment -> Review) and order submission pipeline.');
drawBullet('app.js', 'Main controller orchestrating theme switching, modals, drawer animations, and toast alerts.');

drawSubheading('4.2 Responsive CSS Design System');
drawParagraph(
  'The stylesheet uses CSS Custom Properties (--primary, --bg-surface, --text-primary) to enable instant Dark/Light mode switching. ' +
  'Flexbox and CSS Grid provide responsive layouts across mobile, tablet, and widescreen displays.'
);

doc.addPage();

// -------------------------------------------------------------
// CHAPTER 5: INTERVIEW PREPARATION & LOR TALKING POINTS
// -------------------------------------------------------------
drawHeader('Chapter 5: Technical Interview Talking Points & LOR Guide');

drawParagraph(
  'When presenting this project to interviewers, evaluators, or requesting letters of recommendation, highlight your architectural decisions and engineering mindset.'
);

drawSubheading('5.1 How to Explain This Project (The 60-Second Elevator Pitch)');
drawParagraph(
  '"I engineered NovaMarket, a full-stack e-commerce web application with a responsive Vanilla JS frontend and an Express.js backend backed by SQLite. ' +
  'Key features include real-time catalog search and category filtering, persistent shopping cart management with coupon calculation, ' +
  'multi-step checkout with stock deduction transactions, JWT-based user authentication with bcrypt password hashing, an admin order management panel, ' +
  'and automated server-side PDF invoice generation using PDFKit."'
);

drawSubheading('5.2 Common Interview Questions & Winning Answers:');
drawBullet(
  'Q: Why did you validate order totals and discounts on the server instead of trusting client totals?',
  'A: Client-side values can be tampered with via browser dev tools or scripts. The server must be the single source of truth for stock quantities, item unit prices, coupon eligibility, and taxes.'
);
drawBullet(
  'Q: How did you implement inventory concurrency?',
  'A: In the POST /api/orders route, we verify stock availability per product before deducting quantities using SQL constraints (UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?).'
);
drawBullet(
  'Q: How does the application maintain authentication state across page reloads?',
  'A: The signed JWT token is stored securely in browser localStorage and validated against /api/auth/me upon app initialization.'
);

drawSubheading('5.3 How to Run the Project Locally:');
drawCodeBox(
`# 1. Clone repository and navigate to project folder
cd novamarket-ecommerce

# 2. Install all dependencies
npm install

# 3. Seed sample products, demo users, and coupons
npm run seed

# 4. Start the server
npm start

# 5. Open browser at: http://localhost:3000`
);

// Final Page Numbering
const range = doc.bufferedPageRange();
for (let i = range.start; i < range.start + range.count; i++) {
  doc.switchToPage(i);
  doc.fontSize(8).fillColor(MUTED).text(
    `NovaMarket Full-Stack E-Commerce Learning Guide  |  Page ${i + 1} of ${range.count}`,
    50,
    780,
    { align: 'center', width: 495 }
  );
}

doc.end();

stream.on('finish', () => {
  console.log(`✅ Learning Guide PDF generated successfully at: ${pdfPath}`);
});
