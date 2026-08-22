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

    // Check if seeds are already inserted
    const cityCount = await dbGet('SELECT COUNT(*) as count FROM seed_cities');
    if (cityCount.count === 0) {
      console.log('Seeding default cities database...');
      
      const cities = [
        { name: 'Paris', country: 'France', cost_index: 4, popularity: 5, description: 'The City of Light, famous for Eiffel Tower, art museums, and cafes.', image_url: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&auto=format&fit=crop&q=60' },
        { name: 'Tokyo', country: 'Japan', cost_index: 4, popularity: 5, description: 'A bustling metropolis blending ultra-modern tech with historic temples.', image_url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&auto=format&fit=crop&q=60' },
        { name: 'New York', country: 'United States', cost_index: 5, popularity: 5, description: 'The Big Apple, featuring Broadway, Times Square, and Central Park.', image_url: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=600&auto=format&fit=crop&q=60' },
        { name: 'Cairo', country: 'Egypt', cost_index: 2, popularity: 4, description: 'Gateway to the Great Pyramids, rich history, and vibrant bazaars.', image_url: 'https://images.unsplash.com/photo-1572252017450-47b2a6797a7a?w=600&auto=format&fit=crop&q=60' },
        { name: 'Sydney', country: 'Australia', cost_index: 4, popularity: 4, description: 'Harborside city famous for its Opera House and gorgeous Bondi Beach.', image_url: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&auto=format&fit=crop&q=60' },
        { name: 'Rome', country: 'Italy', cost_index: 3, popularity: 5, description: 'Eternal City filled with ancient relics, delicious food, and lively plazas.', image_url: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&auto=format&fit=crop&q=60' },
        { name: 'Reykjavik', country: 'Iceland', cost_index: 5, popularity: 4, description: 'A gateway to dramatic landscapes, hot springs, and Northern Lights.', image_url: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&auto=format&fit=crop&q=60' },
        { name: 'Cape Town', country: 'South Africa', cost_index: 2, popularity: 4, description: 'Stunning port city overlooked by the magnificent Table Mountain.', image_url: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=600&auto=format&fit=crop&q=60' },
        { name: 'London', country: 'United Kingdom', cost_index: 4, popularity: 5, description: 'Historic capital with iconic Big Ben, royal parks, and rich theatre scene.', image_url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&auto=format&fit=crop&q=60' },
        { name: 'Rio de Janeiro', country: 'Brazil', cost_index: 3, popularity: 4, description: 'Lively beaches, Copacabana, Carnival, and Christ the Redeemer.', image_url: 'https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?w=600&auto=format&fit=crop&q=60' }
      ];

      for (const city of cities) {
        await dbRun(
          'INSERT INTO seed_cities (name, country, cost_index, popularity, description, image_url) VALUES (?, ?, ?, ?, ?, ?)',
          [city.name, city.country, city.cost_index, city.popularity, city.description, city.image_url]
        );
      }

      // Seed default activities for some cities
      const activities = [
        { city: 'Paris', name: 'Visit Eiffel Tower & Seine Cruise', category: 'sightseeing', cost: 45.0, duration: 3.0, time: 'evening', desc: 'Pre-book online tickets to go to the top floor, followed by an evening boat ride.' },
        { city: 'Paris', name: 'Louvre Museum Tour', category: 'sightseeing', cost: 22.0, duration: 4.0, time: 'morning', desc: 'See Mona Lisa, Venus de Milo and thousands of classic art pieces.' },
        { city: 'Paris', name: 'Croissant and Coffee Tasting', category: 'food', cost: 12.0, duration: 1.5, time: 'morning', desc: 'Guided walk through top-rated artisanal patisseries in Le Marais.' },
        { city: 'Paris', name: 'Palace of Versailles Day Trip', category: 'sightseeing', cost: 30.0, duration: 6.0, time: 'morning', desc: 'Explore Hall of Mirrors and grand gardens of King Louis XIV.' },
        { city: 'Tokyo', name: 'Shibuya Crossing & Hachiko Statue', category: 'sightseeing', cost: 0.0, duration: 1.0, time: 'afternoon', desc: 'Cross the world’s busiest pedestrian intersection and view the Shibuya skyline.' },
        { city: 'Tokyo', name: 'Sushi Making Class', category: 'food', cost: 75.0, duration: 2.5, time: 'evening', desc: 'Learn to slice fish and shape perfect nigiri sushi from a local chef.' },
        { city: 'Tokyo', name: 'Shinjuku Gyoen National Garden', category: 'sightseeing', cost: 5.0, duration: 2.0, time: 'morning', desc: 'Peaceful traditional gardens, tea houses, and cherry blossom viewings.' },
        { city: 'Tokyo', name: 'Akihabara Anime & Gaming Tour', category: 'adventure', cost: 15.0, duration: 3.0, time: 'afternoon', desc: 'Tour of retro game shops, maid cafes, and electronic stores.' },
        { city: 'New York', name: 'Empire State Building Observatory', category: 'sightseeing', cost: 48.0, duration: 2.0, time: 'evening', desc: 'Panoramic 360-degree views of New York City skyline from the 86th floor.' },
        { city: 'New York', name: 'Broadway Show Ticket', category: 'entertainment', cost: 120.0, duration: 3.0, time: 'evening', desc: 'Enjoy an award-winning musical at one of Broadway’s historical theatres.' },
        { city: 'New York', name: 'Central Park Bike Rental', category: 'adventure', cost: 25.0, duration: 3.0, time: 'morning', desc: 'Cycle around Bethesda Fountain, Strawberry Fields, and the reservoir.' },
        { city: 'New York', name: 'Street Food Halal Cart Lunch', category: 'food', cost: 10.0, duration: 1.0, time: 'afternoon', desc: 'Try the famous chicken-over-rice with white and hot sauce near Midtown.' },
        { city: 'Cairo', name: 'Pyramids of Giza & Sphinx', category: 'sightseeing', cost: 20.0, duration: 4.0, time: 'morning', desc: 'Visit the oldest of the Seven Wonders of the Ancient World.' },
        { city: 'Cairo', name: 'Khan el-Khalili Bazaar Tour', category: 'food', cost: 5.0, duration: 3.0, time: 'evening', desc: 'Shop spices, souvenirs, and enjoy traditional mint tea in historic Cairo.' },
        { city: 'Cairo', name: 'Nile River Dinner Cruise', category: 'entertainment', cost: 40.0, duration: 3.0, time: 'evening', desc: 'Sail on the Nile with a buffet dinner, belly dancing, and Tanoura show.' },
        { city: 'Sydney', name: 'Sydney Opera House Tour', category: 'sightseeing', cost: 35.0, duration: 1.5, time: 'morning', desc: 'Go behind the scenes of this UNESCO World Heritage architectural marvel.' },
        { city: 'Sydney', name: 'Bondi to Coogee Coastal Walk', category: 'adventure', cost: 0.0, duration: 3.0, time: 'afternoon', desc: 'Stunning clifftop walk with panoramic ocean views and swimming spots.' },
        { city: 'Sydney', name: 'Taronga Zoo Ferry & Entry', category: 'adventure', cost: 55.0, duration: 4.0, time: 'morning', desc: 'See native Australian wildlife with the harbor bridge and opera house backdrop.' }
      ];

      for (const act of activities) {
        await dbRun(
          'INSERT INTO seed_activities (city_name, name, category, cost, duration_hours, time_of_day, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [act.city, act.name, act.category, act.cost, act.duration, act.time, act.desc]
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
