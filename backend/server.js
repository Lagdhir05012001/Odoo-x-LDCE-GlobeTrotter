const express = require('express');
const cors = require('cors');
const { initDb, db } = require('./db');
const routes = require('./routes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable SQLite foreign key cascades
db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON;', (err) => {
    if (err) {
      console.error('Failed to enable foreign keys:', err);
    } else {
      console.log('SQLite foreign keys enabled.');
    }
  });
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', routes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the GlobeTrotter API!' });
});

// Start DB & Express Server
const startServer = async () => {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`GlobeTrotter backend running on port http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start GlobeTrotter server:', error);
    process.exit(1);
  }
};

startServer();
