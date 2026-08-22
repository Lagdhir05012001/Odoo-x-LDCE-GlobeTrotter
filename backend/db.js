const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Promisify database methods
const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const dbExec = (sql) => {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

// Initialize database schema
const initDb = async () => {
  try {
    // Create Users Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        language TEXT DEFAULT 'en',
        photo_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Trips Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS trips (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        description TEXT,
        cover_image TEXT,
        budget_limit REAL DEFAULT 1000.0,
        share_id TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);

    // Create Stops Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS stops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trip_id INTEGER NOT NULL,
        city_name TEXT NOT NULL,
        country TEXT NOT NULL,
        arrival_date TEXT,
        departure_date TEXT,
        order_index INTEGER DEFAULT 0,
        cost_index INTEGER DEFAULT 3,
        popularity INTEGER DEFAULT 3,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE
      )
    `);

    // Create Activities Table
    await dbRun(`
      CREATE TABLE IF NOT EXISTS activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stop_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        cost REAL DEFAULT 0.0,
        duration_hours REAL DEFAULT 1.0,
        time_of_day TEXT DEFAULT 'morning',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (stop_id) REFERENCES stops (id) ON DELETE CASCADE
      )
    `);

    // Create Seed Data for Cities (Popular Destinations)
    await dbRun(`
      CREATE TABLE IF NOT EXISTS seed_cities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        country TEXT NOT NULL,
        cost_index INTEGER NOT NULL,
        popularity INTEGER NOT NULL,
        description TEXT,
        image_url TEXT
      )
    `);

    // Create Seed Data for default activities
    await dbRun(`
      CREATE TABLE IF NOT EXISTS seed_activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        city_name TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        cost REAL NOT NULL,
        duration_hours REAL NOT NULL,
        time_of_day TEXT NOT NULL,
        description TEXT
      )
    `);

    // Seed comprehensive Indian States & Cities + Global Destinations
    const allSeedCities = [
      // --- INDIA: GUJARAT ---
      { name: 'Ahmedabad', country: 'India (Gujarat)', cost_index: 2, popularity: 5, description: 'UNESCO World Heritage city with Sabarmati Ashram, Atal Bridge, and rich Gujarati heritage.', image_url: 'https://images.unsplash.com/photo-1599831104321-739399e4423c?w=600&auto=format&fit=crop&q=60' },
      { name: 'Surat', country: 'India (Gujarat)', cost_index: 2, popularity: 4, description: 'Diamond City and Textile Hub famous for street cuisine (Locho, Ghari) and Dumas Beach.', image_url: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600&auto=format&fit=crop&q=60' },
      { name: 'Vadodara', country: 'India (Gujarat)', cost_index: 2, popularity: 4, description: 'Cultural capital of Gujarat home to the majestic Laxmi Vilas Palace and Sayaji Baug.', image_url: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=60' },
      { name: 'Rajkot', country: 'India (Gujarat)', cost_index: 2, popularity: 3, description: 'Heart of Saurashtra known for Mahatma Gandhi childhood home and vibrant handicrafts.', image_url: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&auto=format&fit=crop&q=60' },
      { name: 'Gir Somnath', country: 'India (Gujarat)', cost_index: 2, popularity: 5, description: 'Home to Asiatic Lions in Gir National Park and the holy Somnath Jyotirlinga Temple.', image_url: 'https://images.unsplash.com/photo-1534177616072-ef7dc120449d?w=600&auto=format&fit=crop&q=60' },
      { name: 'Dwarka', country: 'India (Gujarat)', cost_index: 2, popularity: 5, description: 'Sacred ancient kingdom of Lord Krishna on the Arabian Sea coast.', image_url: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=60' },
      { name: 'Kutch (Rann of Kutch)', country: 'India (Gujarat)', cost_index: 3, popularity: 5, description: 'The Great White Salt Desert, famous for Rann Utsav, handicrafts, and stargazing.', image_url: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=600&auto=format&fit=crop&q=60' },
      { name: 'Statue of Unity (Kevadia)', country: 'India (Gujarat)', cost_index: 2, popularity: 5, description: 'World tallest statue honoring Sardar Vallabhbhai Patel with valley of flowers and dam.', image_url: 'https://images.unsplash.com/photo-1609743522653-52354461cf27?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: MAHARASHTRA ---
      { name: 'Mumbai', country: 'India (Maharashtra)', cost_index: 4, popularity: 5, description: 'City of Dreams, Marine Drive, Gateway of India, Bollywood, and vibrant nightlife.', image_url: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=600&auto=format&fit=crop&q=60' },
      { name: 'Pune', country: 'India (Maharashtra)', cost_index: 3, popularity: 4, description: 'Oxford of the East with Aga Khan Palace, Shaniwar Wada, and pleasant hill getaways.', image_url: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=600&auto=format&fit=crop&q=60' },
      { name: 'Lonavala & Khandala', country: 'India (Maharashtra)', cost_index: 2, popularity: 5, description: 'Picturesque Western Ghats hill station with lush waterfalls and ancient Karla Caves.', image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=60' },
      { name: 'Mahabaleshwar', country: 'India (Maharashtra)', cost_index: 3, popularity: 4, description: 'Strawberry capital surrounded by mist-covered peaks, viewpoints, and Arthur Seat.', image_url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600&auto=format&fit=crop&q=60' },
      { name: 'Nashik', country: 'India (Maharashtra)', cost_index: 2, popularity: 4, description: 'Wine capital of India with Sula Vineyards and sacred Trimbakeshwar Jyotirlinga.', image_url: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600&auto=format&fit=crop&q=60' },
      { name: 'Aurangabad (Chhatrapati Sambhajinagar)', country: 'India (Maharashtra)', cost_index: 2, popularity: 5, description: 'Gateway to UNESCO Ajanta & Ellora rock-cut cave temples and Bibi Ka Maqbara.', image_url: 'https://images.unsplash.com/photo-1600100397608-f010e42f5fa0?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: DELHI NCR ---
      { name: 'New Delhi', country: 'India (Delhi NCR)', cost_index: 3, popularity: 5, description: 'Capital city blending historical monuments (Red Fort, Qutub Minar, India Gate) with cuisine.', image_url: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: RAJASTHAN ---
      { name: 'Jaipur', country: 'India (Rajasthan)', cost_index: 3, popularity: 5, description: 'The Pink City, Amber Fort, Hawa Mahal, City Palace, and royal royal bazaars.', image_url: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=600&auto=format&fit=crop&q=60' },
      { name: 'Udaipur', country: 'India (Rajasthan)', cost_index: 3, popularity: 5, description: 'City of Lakes, royal romance, Lake Pichola boat rides, and grand palaces.', image_url: 'https://images.unsplash.com/photo-1615836245337-f5b9b2303f10?w=600&auto=format&fit=crop&q=60' },
      { name: 'Jodhpur', country: 'India (Rajasthan)', cost_index: 2, popularity: 4, description: 'The Blue City overlooked by the impregnable Mehrangarh Fort and Umaid Bhawan.', image_url: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&auto=format&fit=crop&q=60' },
      { name: 'Jaisalmer', country: 'India (Rajasthan)', cost_index: 3, popularity: 5, description: 'The Golden City of Thar Desert, camel safaris, Sam sand dunes, and living fort.', image_url: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=600&auto=format&fit=crop&q=60' },
      { name: 'Pushkar', country: 'India (Rajasthan)', cost_index: 1, popularity: 4, description: 'Sacred lake town, Brahma Temple, vibrant desert fair, and spiritual tranquility.', image_url: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: GOA ---
      { name: 'North Goa', country: 'India (Goa)', cost_index: 3, popularity: 5, description: 'Pristine beaches, lively shacks, water sports in Calangute/Baga, and Portuguese forts.', image_url: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&auto=format&fit=crop&q=60' },
      { name: 'South Goa', country: 'India (Goa)', cost_index: 3, popularity: 5, description: 'Serene white sand beaches in Palolem and Colva, luxury resorts, and heritage churches.', image_url: 'https://images.unsplash.com/photo-1614082242765-7c98ca0f3df3?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: KERALA ---
      { name: 'Munnar', country: 'India (Kerala)', cost_index: 2, popularity: 5, description: 'Rolling emerald tea plantations, misty valleys, and cool mountain breezes.', image_url: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=600&auto=format&fit=crop&q=60' },
      { name: 'Alleppey (Alappuzha)', country: 'India (Kerala)', cost_index: 3, popularity: 5, description: 'Venice of the East famous for traditional houseboat cruises along tropical backwaters.', image_url: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&auto=format&fit=crop&q=60' },
      { name: 'Kochi (Cochin)', country: 'India (Kerala)', cost_index: 2, popularity: 4, description: 'Historic port city with Chinese fishing nets, Fort Kochi art cafes, and spice markets.', image_url: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=600&auto=format&fit=crop&q=60' },
      { name: 'Wayanad', country: 'India (Kerala)', cost_index: 2, popularity: 4, description: 'Lush waterfalls, Edakkal caves, wildlife sanctuaries, and treehouse stays.', image_url: 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: HIMACHAL PRADESH ---
      { name: 'Manali', country: 'India (Himachal Pradesh)', cost_index: 2, popularity: 5, description: 'Snow-capped Himalayas, Solang Valley adventures, Rohtang Pass, and cafe culture.', image_url: 'https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=600&auto=format&fit=crop&q=60' },
      { name: 'Shimla', country: 'India (Himachal Pradesh)', cost_index: 2, popularity: 5, description: 'Queen of Hills, Mall Road, colonial architecture, and scenic toy train journey.', image_url: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600&auto=format&fit=crop&q=60' },
      { name: 'Dharamshala & McLeodganj', country: 'India (Himachal Pradesh)', cost_index: 2, popularity: 4, description: 'Home of the Dalai Lama, Tibetan monasteries, Triund trek, and cedar forests.', image_url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600&auto=format&fit=crop&q=60' },
      { name: 'Spiti Valley', country: 'India (Himachal Pradesh)', cost_index: 3, popularity: 4, description: 'High altitude cold desert, Key Monastery, Chandratal lake, and starry skies.', image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: UTTARAKHAND ---
      { name: 'Rishikesh', country: 'India (Uttarakhand)', cost_index: 1, popularity: 5, description: 'Yoga Capital of the World, Ganga Aarti, river rafting, and bungee jumping.', image_url: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=600&auto=format&fit=crop&q=60' },
      { name: 'Nainital & Mussoorie', country: 'India (Uttarakhand)', cost_index: 2, popularity: 5, description: 'Serene mountain lakes, Kempty falls, viewpoints, and pleasant Himalayan retreats.', image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: UTTAR PRADESH ---
      { name: 'Agra', country: 'India (Uttar Pradesh)', cost_index: 2, popularity: 5, description: 'Home to the magnificent Taj Mahal, Agra Fort, and rich Mughal architecture.', image_url: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&auto=format&fit=crop&q=60' },
      { name: 'Varanasi', country: 'India (Uttar Pradesh)', cost_index: 1, popularity: 5, description: 'One of the oldest living spiritual cities, sacred Ganga ghats, and evening Aarti.', image_url: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=600&auto=format&fit=crop&q=60' },
      { name: 'Lucknow', country: 'India (Uttar Pradesh)', cost_index: 2, popularity: 4, description: 'City of Nawabs celebrated for Bara Imambara, Chikankari textiles, and Awadhi kebabs.', image_url: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: KARNATAKA ---
      { name: 'Bengaluru (Bangalore)', country: 'India (Karnataka)', cost_index: 3, popularity: 5, description: 'Silicon Valley of India, craft breweries, lush Lalbagh botanical gardens, and tech vibes.', image_url: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=600&auto=format&fit=crop&q=60' },
      { name: 'Mysuru (Mysore)', country: 'India (Karnataka)', cost_index: 2, popularity: 4, description: 'City of Palaces, illuminated Mysore Palace, silk sarees, and sandalwood.', image_url: 'https://images.unsplash.com/photo-1600100397608-f010e42f5fa0?w=600&auto=format&fit=crop&q=60' },
      { name: 'Hampi', country: 'India (Karnataka)', cost_index: 1, popularity: 5, description: 'UNESCO ruins of Vijayanagara Empire with boulder-strewn landscapes and Virupaksha Temple.', image_url: 'https://images.unsplash.com/photo-1609743522653-52354461cf27?w=600&auto=format&fit=crop&q=60' },
      { name: 'Coorg (Kodagu)', country: 'India (Karnataka)', cost_index: 2, popularity: 4, description: 'Scotland of India with lush coffee plantations, Abbey Falls, and Raja’s Seat.', image_url: 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: TAMIL NADU ---
      { name: 'Chennai', country: 'India (Tamil Nadu)', cost_index: 2, popularity: 4, description: 'Cultural heart with Marina Beach, Kapaleeshwarar Temple, and South Indian filter coffee.', image_url: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600&auto=format&fit=crop&q=60' },
      { name: 'Ooty & Kodaikanal', country: 'India (Tamil Nadu)', cost_index: 2, popularity: 5, description: 'Scenic Nilgiri mountain hill stations, tea estates, boating lakes, and botanical gardens.', image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=60' },

      // --- INDIA: WEST BENGAL & PUNJAB & JAMMU ---
      { name: 'Kolkata', country: 'India (West Bengal)', cost_index: 2, popularity: 5, description: 'City of Joy, Victoria Memorial, Howrah Bridge, iconic yellow taxis, and sweets.', image_url: 'https://images.unsplash.com/photo-1558431382-27e303142255?w=600&auto=format&fit=crop&q=60' },
      { name: 'Darjeeling', country: 'India (West Bengal)', cost_index: 2, popularity: 5, description: 'World-famous tea gardens, Kanchenjunga sunrise from Tiger Hill, and toy train.', image_url: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=600&auto=format&fit=crop&q=60' },
      { name: 'Amritsar', country: 'India (Punjab)', cost_index: 1, popularity: 5, description: 'Spiritual Golden Temple, Wagah Border ceremony, and delicious Amritsari Kulcha.', image_url: 'https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=600&auto=format&fit=crop&q=60' },
      { name: 'Srinagar & Gulmarg', country: 'India (Jammu & Kashmir)', cost_index: 3, popularity: 5, description: 'Paradise on Earth, Dal Lake Shikara rides, gondola snow skiing, and Mughal gardens.', image_url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600&auto=format&fit=crop&q=60' },
      { name: 'Leh Ladakh', country: 'India (Ladakh)', cost_index: 3, popularity: 5, description: 'Pangong Lake, Khardung La pass, high-altitude monasteries, and moon landscapes.', image_url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop&q=60' },

      // --- GLOBAL DESTINATIONS ---
      { name: 'Paris', country: 'France', cost_index: 4, popularity: 5, description: 'The City of Light, famous for Eiffel Tower, art museums, and cafes.', image_url: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&auto=format&fit=crop&q=60' },
      { name: 'Tokyo', country: 'Japan', cost_index: 4, popularity: 5, description: 'A bustling metropolis blending ultra-modern tech with historic temples.', image_url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&auto=format&fit=crop&q=60' },
      { name: 'New York', country: 'United States', cost_index: 4, popularity: 5, description: 'The Big Apple, featuring Broadway, Times Square, and Central Park.', image_url: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=600&auto=format&fit=crop&q=60' },
      { name: 'London', country: 'United Kingdom', cost_index: 4, popularity: 5, description: 'Historic capital with iconic Big Ben, royal parks, and rich theatre scene.', image_url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&auto=format&fit=crop&q=60' },
      { name: 'Dubai', country: 'United Arab Emirates', cost_index: 4, popularity: 5, description: 'Futuristic skyscrapers, Burj Khalifa, luxury desert safaris, and mega malls.', image_url: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&auto=format&fit=crop&q=60' },
      { name: 'Bali', country: 'Indonesia', cost_index: 2, popularity: 5, description: 'Tropical paradise with lush rice terraces, sacred temples, surf breaks, and retreats.', image_url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&auto=format&fit=crop&q=60' },
      { name: 'Rome', country: 'Italy', cost_index: 3, popularity: 5, description: 'Eternal City filled with ancient Colosseum relics, delicious pasta, and fountains.', image_url: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&auto=format&fit=crop&q=60' },
      { name: 'Sydney', country: 'Australia', cost_index: 4, popularity: 4, description: 'Harborside city famous for its Opera House and gorgeous Bondi Beach.', image_url: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&auto=format&fit=crop&q=60' },
      { name: 'Singapore City', country: 'Singapore', cost_index: 4, popularity: 5, description: 'Gardens by the Bay, Marina Bay Sands, futuristic supertrees, and clean gardens.', image_url: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=600&auto=format&fit=crop&q=60' },
      { name: 'Zurich & Alps', country: 'Switzerland', cost_index: 4, popularity: 5, description: 'Crystal lakes, snow-capped alpine peaks, scenic mountain trains, and Swiss chocolate.', image_url: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=600&auto=format&fit=crop&q=60' },
      { name: 'Cairo', country: 'Egypt', cost_index: 2, popularity: 4, description: 'Gateway to the Great Pyramids, rich history, and vibrant bazaars.', image_url: 'https://images.unsplash.com/photo-1572252017450-47b2a6797a7a?w=600&auto=format&fit=crop&q=60' },
      { name: 'Bangkok & Phuket', country: 'Thailand', cost_index: 2, popularity: 5, description: 'Golden temples, street food night markets, tropical island hopping, and vibrant culture.', image_url: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=600&auto=format&fit=crop&q=60' }
    ];

    // Seed or update cities
    for (const city of allSeedCities) {
      const existing = await dbGet('SELECT id FROM seed_cities WHERE name = ?', [city.name]);
      if (!existing) {
        await dbRun(
          'INSERT INTO seed_cities (name, country, cost_index, popularity, description, image_url) VALUES (?, ?, ?, ?, ?, ?)',
          [city.name, city.country, city.cost_index, city.popularity, city.description, city.image_url]
        );
      }
    }

    // Seed default admin user if not exists
    const adminUser = await dbGet('SELECT * FROM users WHERE email = ?', ['admin@globetrotter.com']);
    if (!adminUser) {
      console.log('Seeding admin user...');
      const hash = await bcrypt.hash('admin123', 10);
      await dbRun(
        'INSERT INTO users (name, email, password_hash, language, photo_url) VALUES (?, ?, ?, ?, ?)',
        ['Admin Globetrotter', 'admin@globetrotter.com', hash, 'en', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=60']
      );
    }

    console.log('Database tables verified/initialized successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
  }
};

module.exports = {
  db,
  dbRun,
  dbGet,
  dbAll,
  dbExec,
  initDb
};
