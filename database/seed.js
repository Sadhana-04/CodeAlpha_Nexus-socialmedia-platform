const bcrypt = require('bcryptjs');
const { dbAsync, initSchema } = require('./db');

async function seedDatabase() {
  console.log('Seeding NovaMarket database with initial sample data...');
  await initSchema();

  // 1. Seed Users (if not already seeded)
  const existingUsers = await dbAsync.all('SELECT * FROM users');
  if (existingUsers.length === 0) {
    const salt = await bcrypt.genSalt(10);
    const customerPassword = await bcrypt.hash('password123', salt);
    const adminPassword = await bcrypt.hash('admin123', salt);

    await dbAsync.run(
      `INSERT INTO users (name, email, password_hash, role, address, phone) VALUES (?, ?, ?, ?, ?, ?)`,
      ['Demo Customer', 'customer@novamarket.com', customerPassword, 'customer', '123 Market Street, San Francisco, CA 94105', '+1 (555) 234-5678']
    );

    await dbAsync.run(
      `INSERT INTO users (name, email, password_hash, role, address, phone) VALUES (?, ?, ?, ?, ?, ?)`,
      ['Store Admin', 'admin@novamarket.com', adminPassword, 'admin', '789 Executive Blvd, Silicon Valley, CA 94025', '+1 (555) 987-6543']
    );

    console.log('Demo users seeded (customer@novamarket.com / admin@novamarket.com).');
  }

  // 2. Seed Coupons
  const existingCoupons = await dbAsync.all('SELECT * FROM coupons');
  if (existingCoupons.length === 0) {
    const coupons = [
      { code: 'WELCOME10', discount_percent: 10, discount_amount: 0, min_order: 20, description: '10% off on your order over $20' },
      { code: 'NOVA20', discount_percent: 20, discount_amount: 0, min_order: 100, description: '20% off on orders over $100' },
      { code: 'FREESHIP', discount_percent: 0, discount_amount: 15, min_order: 50, description: '$15 off (Free Express Shipping)' },
      { code: 'FESTIVE50', discount_percent: 0, discount_amount: 50, min_order: 250, description: '$50 instant discount over $250' }
    ];

    for (const c of coupons) {
      await dbAsync.run(
        `INSERT INTO coupons (code, discount_percent, discount_amount, min_order, description, is_active) VALUES (?, ?, ?, ?, ?, 1)`,
        [c.code, c.discount_percent, c.discount_amount, c.min_order, c.description]
      );
    }
    console.log('Coupons seeded.');
  }

  // 3. Seed Products
  const existingProducts = await dbAsync.all('SELECT * FROM products');
  if (existingProducts.length === 0) {
    const products = [
      {
        title: 'Nova Acoustic Pro Noise-Cancelling Headphones',
        description: 'Engineered for audio perfection. Features hybrid active noise cancellation, custom 40mm titanium drivers, and an astonishing 45-hour battery life with ultra-fast USB-C charging.',
        price: 199.99,
        original_price: 249.99,
        category: 'Audio',
        image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        stock: 35,
        rating: 4.8,
        rating_count: 142,
        featured: 1,
        tags: 'audio,bluetooth,headphones,anc',
        specs_json: JSON.stringify({
          "Driver Size": "40mm Titanium",
          "Battery Life": "45 Hours",
          "Connectivity": "Bluetooth 5.3 & 3.5mm AUX",
          "Weight": "250g",
          "Warranty": "2 Years International"
        })
      },
      {
        title: 'Nova Pulse Horizon Smartwatch',
        description: 'Your ultimate wellness & productivity companion. Features a vibrant 1.43" AMOLED retina display, continuous heart rate & SpO2 tracking, GPS navigation, and 5ATM water resistance.',
        price: 149.50,
        original_price: 189.00,
        category: 'Wearables',
        image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        stock: 22,
        rating: 4.7,
        rating_count: 98,
        featured: 1,
        tags: 'smartwatch,fitness,wearables,gps',
        specs_json: JSON.stringify({
          "Display": "1.43-inch AMOLED (466x466)",
          "Battery": "Up to 14 Days",
          "Waterproof": "5 ATM (50m)",
          "Sensors": "Heart Rate, SpO2, Accelerometer, Barometer",
          "OS Compatibility": "iOS & Android"
        })
      },
      {
        title: 'Lumina Ergonomic Mechanical Keyboard',
        description: 'Crafted for creators and coders. Low-profile hot-swappable tactile switches, per-key RGB backlighting, aircraft-grade aluminum top plate, and tri-mode wireless connectivity.',
        price: 119.00,
        original_price: 139.99,
        category: 'Electronics',
        image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
        stock: 18,
        rating: 4.9,
        rating_count: 215,
        featured: 1,
        tags: 'keyboard,gaming,office,mechanical',
        specs_json: JSON.stringify({
          "Switch Type": "Gateron Brown Tactile (Hot-swap)",
          "Layout": "75% Compact (84 Keys)",
          "Connectivity": "2.4Ghz Wireless, Bluetooth 5.1, Type-C",
          "Battery": "4000mAh (Up to 200h without RGB)",
          "Backlight": "RGB with 18 dynamic effects"
        })
      },
      {
        title: 'AeroStream 4K Ultra-HD Webcam',
        description: 'Broadcast-quality 4K 60fps streaming camera with dual stereo noise-reducing microphones, AI auto-framing, HDR lens coating, and privacy shutter.',
        price: 89.99,
        original_price: 109.99,
        category: 'Electronics',
        image_url: 'https://images.unsplash.com/photo-1588508065123-287b28e013da?auto=format&fit=crop&w=800&q=80',
        stock: 40,
        rating: 4.6,
        rating_count: 76,
        featured: 0,
        tags: 'webcam,streaming,camera,video',
        specs_json: JSON.stringify({
          "Resolution": "4K UHD @ 30fps / 1080p @ 60fps",
          "Field of View": "90° Wide Angle",
          "Microphone": "Dual Omni-directional with AI Noise Reduction",
          "Mount": "Universal Monitor Clip & Tripod Thread"
        })
      },
      {
        title: 'Vanguard Minimalist Leather Backpack',
        description: 'Sleek, water-resistant full-grain synthetic leather backpack with dedicated 16-inch padded laptop compartment, anti-theft hidden pockets, and ergonomic airflow back cushioning.',
        price: 79.00,
        original_price: 99.00,
        category: 'Fashion',
        image_url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
        stock: 25,
        rating: 4.7,
        rating_count: 110,
        featured: 1,
        tags: 'backpack,fashion,travel,accessories',
        specs_json: JSON.stringify({
          "Capacity": "22 Liters",
          "Laptop Sleeve": "Fits up to 16.2-inch laptops",
          "Material": "Waterproof PU Leather & YKK Zippers",
          "Dimensions": "43 x 30 x 14 cm"
        })
      },
      {
        title: 'Zenith Studio Soundbar & Subwoofer',
        description: 'Immersive cinematic audio with Dolby Atmos support, 2.1 channel spatial sound, wireless down-firing subwoofer, optical input, and Bluetooth streaming.',
        price: 159.00,
        original_price: 219.00,
        category: 'Audio',
        image_url: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80',
        stock: 14,
        rating: 4.5,
        rating_count: 64,
        featured: 0,
        tags: 'soundbar,audio,home theater,speaker',
        specs_json: JSON.stringify({
          "Power Output": "180W Peak Power",
          "Audio Tech": "Dolby Digital & Virtual 3D Surround",
          "Inputs": "HDMI ARC, Optical, AUX, USB, Bluetooth",
          "Subwoofer": "5.25-inch Wireless Subwoofer"
        })
      },
      {
        title: 'Precision Touch Wireless Charging Desk Pad',
        description: 'Premium vegan leather desk mat with an integrated 15W Qi fast wireless charging dock, anti-slip suede base, and waterproof coating.',
        price: 45.00,
        original_price: 59.99,
        category: 'Accessories',
        image_url: 'https://images.unsplash.com/photo-1616440347437-b1c73416efc2?auto=format&fit=crop&w=800&q=80',
        stock: 50,
        rating: 4.8,
        rating_count: 89,
        featured: 0,
        tags: 'deskpad,charging,office,accessories',
        specs_json: JSON.stringify({
          "Size": "90cm x 40cm (35.4 x 15.7 in)",
          "Wireless Charger": "15W Qi Fast Charging",
          "Material": "Eco-friendly PU Leather + Microfiber",
          "Compatibility": "All Qi-enabled phones & earbuds"
        })
      },
      {
        title: 'Aura Smart Mood Ambient Lamp',
        description: 'Transform your space with 16 million colors, dynamic music sync, gentle sunrise alarm simulator, and voice control via Google Home & Alexa.',
        price: 49.99,
        original_price: 69.99,
        category: 'Home',
        image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
        stock: 30,
        rating: 4.6,
        rating_count: 135,
        featured: 1,
        tags: 'smart home,lamp,lighting,decor',
        specs_json: JSON.stringify({
          "Color Range": "16M RGB + 2700K-6500K Warm/Cool White",
          "Connectivity": "Wi-Fi 2.4GHz + Bluetooth",
          "Lifespan": "30,000 Hours",
          "Control": "App, Touch Panel & Smart Assistants"
        })
      },
      {
        title: 'Velocity Pro Wireless Gaming Mouse',
        description: 'Ultra-lightweight 58g honeycomb chassis, 26,000 DPI optical sensor, optical micro-switches rated for 90 million clicks, and frictionless 100% PTFE feet.',
        price: 69.99,
        original_price: 89.99,
        category: 'Electronics',
        image_url: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
        stock: 28,
        rating: 4.9,
        rating_count: 180,
        featured: 0,
        tags: 'mouse,gaming,electronics,wireless',
        specs_json: JSON.stringify({
          "Weight": "58 grams",
          "Sensor": "PixArt 3395 (26,000 DPI)",
          "Polling Rate": "1000Hz (1ms response time)",
          "Battery Life": "80 Hours gaming time"
        })
      },
      {
        title: 'Classic Chronograph Stainless Steel Watch',
        description: 'Timeless luxury styling featuring Japanese quartz movement, scratch-resistant sapphire crystal glass, 30m water resistance, and interchangeable genuine leather straps.',
        price: 129.00,
        original_price: 175.00,
        category: 'Fashion',
        image_url: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
        stock: 15,
        rating: 4.8,
        rating_count: 67,
        featured: 0,
        tags: 'watch,luxury,fashion,accessories',
        specs_json: JSON.stringify({
          "Case Diameter": "42mm",
          "Glass": "Sapphire Crystal with Anti-Reflective Coating",
          "Movement": "Japanese Miyota Quartz",
          "Strap": "Italian Full-Grain Leather"
        })
      },
      {
        title: 'Thermal insulated Stainless Steel Bottle (750ml)',
        description: 'Double-wall vacuum insulation keeps drinks ice cold for 24 hours or piping hot for 12 hours. 100% BPA-free, leak-proof magnetic lid, and durable powder-coat finish.',
        price: 28.50,
        original_price: 35.00,
        category: 'Home',
        image_url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
        stock: 60,
        rating: 4.9,
        rating_count: 312,
        featured: 0,
        tags: 'bottle,fitness,home,eco-friendly',
        specs_json: JSON.stringify({
          "Volume": "750 ml (25 oz)",
          "Material": "18/8 Pro-Grade Stainless Steel",
          "Insulation": "TempShield Double Wall Vacuum",
          "Dishwasher Safe": "Yes"
        })
      },
      {
        title: 'Urban Sound Pods True Wireless Earbuds',
        description: 'Crystal clear calls with quad environmental noise cancellation mics, deep bass 11mm dynamic drivers, IPX7 sweatproof rating, and wireless charging case.',
        price: 59.99,
        original_price: 79.99,
        category: 'Audio',
        image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
        stock: 45,
        rating: 4.7,
        rating_count: 155,
        featured: 1,
        tags: 'earbuds,bluetooth,audio,wireless',
        specs_json: JSON.stringify({
          "Playtime": "8h on earbuds + 32h with case",
          "Waterproof": "IPX7 certified",
          "Latency": "45ms Low Latency Game Mode",
          "Bluetooth": "v5.3 Fast Pair"
        })
      }
    ];

    for (const p of products) {
      const result = await dbAsync.run(
        `INSERT INTO products (title, description, price, original_price, category, image_url, stock, rating, rating_count, featured, tags, specs_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.title, p.description, p.price, p.original_price, p.category, p.image_url, p.stock, p.rating, p.rating_count, p.featured, p.tags, p.specs_json]
      );

      // Seed 2 sample reviews for each product
      await dbAsync.run(
        `INSERT INTO reviews (product_id, user_name, rating, comment) VALUES (?, ?, ?, ?)`,
        [result.lastID, 'Alex Morgan', 5, 'Exceptional quality! Exactly what I was looking for. Fast shipping and very premium feel.']
      );
      await dbAsync.run(
        `INSERT INTO reviews (product_id, user_name, rating, comment) VALUES (?, ?, ?, ?)`,
        [result.lastID, 'Sarah Jenkins', 4, 'Great product overall, battery and build quality are amazing. Definitely recommend!']
      );
    }

    console.log(`Seeded ${products.length} products with reviews.`);
  }

  // 4. Seed Sample Orders for Demo User (so order history is instantly populated)
  const existingOrders = await dbAsync.all('SELECT * FROM orders');
  if (existingOrders.length === 0) {
    const demoUser = await dbAsync.get('SELECT * FROM users WHERE email = ?', ['customer@novamarket.com']);
    if (demoUser) {
      const orderRes = await dbAsync.run(
        `INSERT INTO orders (order_number, user_id, user_name, user_email, shipping_address, payment_method, subtotal, tax, shipping_fee, discount, total, status, tracking_number)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ['ORD-89241', demoUser.id, demoUser.name, demoUser.email, demoUser.address, 'Credit Card (•••• 4242)', 199.99, 16.00, 0.00, 20.00, 195.99, 'Delivered', 'TRK-NV-901842']
      );

      const product = await dbAsync.get('SELECT * FROM products LIMIT 1');
      if (product) {
        await dbAsync.run(
          `INSERT INTO order_items (order_id, product_id, product_title, product_image, unit_price, quantity, subtotal)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderRes.lastID, product.id, product.title, product.image_url, product.price, 1, product.price]
        );
      }
      console.log('Sample demo order created for customer@novamarket.com.');
    }
  }

  console.log('✅ NovaMarket Database Seeding Completed Successfully!');
}

// If run directly via node database/seed.js
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Failed to seed database:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
