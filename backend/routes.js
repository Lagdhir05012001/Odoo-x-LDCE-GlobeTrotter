const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { dbRun, dbGet, dbAll } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'globetrotter_secret_key_12345';

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// ---------------- AUTH ROUTES ----------------

// Register User
router.post('/auth/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please fill in all fields' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }

  try {
    const existingUser = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const photoUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`;

    const result = await dbRun(
      'INSERT INTO users (name, email, password_hash, photo_url) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, photoUrl]
    );

    const token = jwt.sign({ id: result.id, name, email }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: { id: result.id, name, email, photo_url: photoUrl }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Login User
router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please fill in all fields' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        language: user.language,
        photo_url: user.photo_url
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// ---------------- USER PROFILE ----------------

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await dbGet('SELECT id, name, email, language, photo_url, created_at FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving profile' });
  }
});

router.put('/profile', authenticateToken, async (req, res) => {
  const { name, email, language, photo_url } = req.body;
  try {
    await dbRun(
      'UPDATE users SET name = ?, email = ?, language = ?, photo_url = ? WHERE id = ?',
      [name, email, language, photo_url, req.user.id]
    );
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

router.delete('/profile', authenticateToken, async (req, res) => {
  try {
    // Cascade delete on sqlite will handle related trips/stops/activities if enabled
    // Ensure foreign keys are enabled in sqlite (we'll run PRAGMA foreign_keys = ON in server.js)
    await dbRun('DELETE FROM users WHERE id = ?', [req.user.id]);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting account' });
  }
});

const { sendTripCreatedEmail } = require('./mailer');

// ---------------- CITIES & ACTIVITIES DICTIONARY ----------------

// Search cities
router.get('/cities', async (req, res) => {
  const { q } = req.query;
  try {
    let cities;
    if (q) {
      cities = await dbAll(
        'SELECT * FROM seed_cities WHERE name LIKE ? OR country LIKE ? ORDER BY popularity DESC LIMIT 100',
        [`%${q}%`, `%${q}%`]
      );
    } else {
      cities = await dbAll('SELECT * FROM seed_cities ORDER BY popularity DESC, country ASC LIMIT 100');
    }
    res.json(cities);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving cities' });
  }
});

// Retrieve default activities for a city to guide users
router.get('/activities/recommend', async (req, res) => {
  const { city } = req.query;
  try {
    let activities;
    if (city) {
      activities = await dbAll('SELECT * FROM seed_activities WHERE city_name LIKE ?', [`%${city}%`]);
    } else {
      activities = await dbAll('SELECT * FROM seed_activities LIMIT 20');
    }
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving recommended activities' });
  }
});

// ---------------- TRIP CRUD ROUTES ----------------

// Get all trips for current user
router.get('/trips', authenticateToken, async (req, res) => {
  try {
    const trips = await dbAll(`
      SELECT t.*, COUNT(s.id) as stops_count, IFNULL(SUM(a.cost), 0) as current_expense 
      FROM trips t
      LEFT JOIN stops s ON t.id = s.trip_id
      LEFT JOIN activities a ON s.id = a.stop_id
      WHERE t.user_id = ?
      GROUP BY t.id
      ORDER BY t.start_date ASC
    `, [req.user.id]);
    res.json(trips);
  } catch (error) {
    console.error('Get trips error:', error);
    res.status(500).json({ message: 'Error retrieving trips' });
  }
});

// Create a new trip & Send Real-time Confirmation Email
router.post('/trips', authenticateToken, async (req, res) => {
  const { name, start_date, end_date, description, cover_image, budget_limit } = req.body;
  if (!name || !start_date || !end_date) {
    return res.status(400).json({ message: 'Trip name, start date, and end date are required' });
  }

  const share_id = Math.random().toString(36).substring(2, 11);
  const finalCover = cover_image || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&auto=format&fit=crop&q=60';

  try {
    const result = await dbRun(
      'INSERT INTO trips (user_id, name, start_date, end_date, description, cover_image, budget_limit, share_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, start_date, end_date, description, finalCover, budget_limit || 1000.0, share_id]
    );

    // Get user details for sending real-time confirmation email
    const user = await dbGet('SELECT name, email FROM users WHERE id = ?', [req.user.id]);
    
    let emailResult = { success: false };
    if (user && user.email) {
      emailResult = await sendTripCreatedEmail({
        toEmail: user.email,
        userName: user.name,
        tripName: name,
        startDate: start_date,
        endDate: end_date,
        budget: budget_limit || 1000.0,
        description,
        shareUrl: `http://localhost:5173/?share=${share_id}`
      });
    }

    res.status(201).json({ 
      id: result.id, 
      name, 
      start_date, 
      end_date, 
      description, 
      cover_image: finalCover, 
      budget_limit, 
      share_id,
      emailSent: emailResult.success,
      recipientEmail: user ? user.email : null,
      emailPreviewUrl: emailResult.previewUrl || null
    });
  } catch (error) {
    console.error('Create trip error:', error);
    res.status(500).json({ message: 'Error creating trip' });
  }
});

// Get a single detailed trip with stops and activities
router.get('/trips/:id', authenticateToken, async (req, res) => {
  try {
    const trip = await dbGet('SELECT * FROM trips WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Get stops
    const stops = await dbAll('SELECT * FROM stops WHERE trip_id = ? ORDER BY order_index ASC', [req.params.id]);
    
    // Get activities for all stops
    for (let i = 0; i < stops.length; i++) {
      const activities = await dbAll('SELECT * FROM activities WHERE stop_id = ? ORDER BY id ASC', [stops[i].id]);
      stops[i].activities = activities;
    }

    res.json({ ...trip, stops });
  } catch (error) {
    console.error('Get detailed trip error:', error);
    res.status(500).json({ message: 'Error retrieving trip details' });
  }
});

// Update trip meta
router.put('/trips/:id', authenticateToken, async (req, res) => {
  const { name, start_date, end_date, description, cover_image, budget_limit } = req.body;
  try {
    const trip = await dbGet('SELECT id FROM trips WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    await dbRun(
      'UPDATE trips SET name = ?, start_date = ?, end_date = ?, description = ?, cover_image = ?, budget_limit = ? WHERE id = ?',
      [name, start_date, end_date, description, cover_image, budget_limit, req.params.id]
    );

    res.json({ message: 'Trip updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating trip' });
  }
});

// Delete a trip
router.delete('/trips/:id', authenticateToken, async (req, res) => {
  try {
    const result = await dbRun('DELETE FROM trips WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (result.changes === 0) {
      return res.status(404).json({ message: 'Trip not found or unauthorized' });
    }
    res.json({ message: 'Trip deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting trip' });
  }
});

// ---------------- STOPS MANAGEMENT ----------------

// Add a stop to a trip
router.post('/trips/:id/stops', authenticateToken, async (req, res) => {
  const { city_name, country, arrival_date, departure_date, cost_index, popularity } = req.body;
  if (!city_name || !country) {
    return res.status(400).json({ message: 'City name and country are required' });
  }

  try {
    const trip = await dbGet('SELECT id FROM trips WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    // Determine order index
    const countRow = await dbGet('SELECT COUNT(*) as count FROM stops WHERE trip_id = ?', [req.params.id]);
    const orderIndex = countRow.count;

    const result = await dbRun(
      'INSERT INTO stops (trip_id, city_name, country, arrival_date, departure_date, order_index, cost_index, popularity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.params.id, city_name, country, arrival_date, departure_date, orderIndex, cost_index || 3, popularity || 3]
    );

    res.status(201).json({
      id: result.id,
      trip_id: req.params.id,
      city_name,
      country,
      arrival_date,
      departure_date,
      order_index: orderIndex,
      cost_index,
      popularity,
      activities: []
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adding stop to trip' });
  }
});

// Update/Reorder stops
router.put('/trips/:id/stops/reorder', authenticateToken, async (req, res) => {
  const { stops } = req.body; // Array of { id, order_index }
  if (!Array.isArray(stops)) {
    return res.status(400).json({ message: 'Invalid data format' });
  }

  try {
    const trip = await dbGet('SELECT id FROM trips WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    for (const stop of stops) {
      await dbRun('UPDATE stops SET order_index = ? WHERE id = ? AND trip_id = ?', [stop.order_index, stop.id, req.params.id]);
    }

    res.json({ message: 'Stops reordered successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error reordering stops' });
  }
});

// Delete a stop
router.delete('/trips/:tripId/stops/:stopId', authenticateToken, async (req, res) => {
  try {
    const trip = await dbGet('SELECT id FROM trips WHERE id = ? AND user_id = ?', [req.params.tripId, req.user.id]);
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found' });
    }

    await dbRun('DELETE FROM stops WHERE id = ? AND trip_id = ?', [req.params.stopId, req.params.tripId]);
    
    // Readjust remaining order indexes
    const remainingStops = await dbAll('SELECT id FROM stops WHERE trip_id = ? ORDER BY order_index ASC', [req.params.tripId]);
    for (let i = 0; i < remainingStops.length; i++) {
      await dbRun('UPDATE stops SET order_index = ? WHERE id = ?', [i, remainingStops[i].id]);
    }

    res.json({ message: 'Stop deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting stop' });
  }
});

// ---------------- ACTIVITIES MANAGEMENT ----------------

// Add an activity to a stop
router.post('/stops/:stopId/activities', authenticateToken, async (req, res) => {
  const { name, category, cost, duration_hours, time_of_day, notes } = req.body;
  if (!name || !category) {
    return res.status(400).json({ message: 'Activity name and category are required' });
  }

  try {
    // Verify stop belongs to user's trip
    const stop = await dbGet(`
      SELECT s.id FROM stops s 
      JOIN trips t ON s.trip_id = t.id 
      WHERE s.id = ? AND t.user_id = ?
    `, [req.params.stopId, req.user.id]);

    if (!stop) {
      return res.status(404).json({ message: 'Stop not found or unauthorized' });
    }

    const result = await dbRun(
      'INSERT INTO activities (stop_id, name, category, cost, duration_hours, time_of_day, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.params.stopId, name, category, cost || 0.0, duration_hours || 1.0, time_of_day || 'morning', notes]
    );

    res.status(201).json({
      id: result.id,
      stop_id: parseInt(req.params.stopId),
      name,
      category,
      cost: cost || 0.0,
      duration_hours: duration_hours || 1.0,
      time_of_day: time_of_day || 'morning',
      notes
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adding activity' });
  }
});

// Delete an activity
router.delete('/activities/:activityId', authenticateToken, async (req, res) => {
  try {
    // Verify user ownership
    const activity = await dbGet(`
      SELECT a.id FROM activities a
      JOIN stops s ON a.stop_id = s.id
      JOIN trips t ON s.trip_id = t.id
      WHERE a.id = ? AND t.user_id = ?
    `, [req.params.activityId, req.user.id]);

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found or unauthorized' });
    }

    await dbRun('DELETE FROM activities WHERE id = ?', [req.params.activityId]);
    res.json({ message: 'Activity deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting activity' });
  }
});

// ---------------- PUBLIC SHARE LINKS ----------------

// Get shared trip by share_id (No token required)
router.get('/public/trips/:shareId', async (req, res) => {
  try {
    const trip = await dbGet('SELECT id, name, start_date, end_date, description, cover_image, budget_limit, share_id FROM trips WHERE share_id = ?', [req.params.shareId]);
    if (!trip) {
      return res.status(404).json({ message: 'Public trip not found' });
    }

    const stops = await dbAll('SELECT * FROM stops WHERE trip_id = ? ORDER BY order_index ASC', [trip.id]);
    for (let i = 0; i < stops.length; i++) {
      const activities = await dbAll('SELECT * FROM activities WHERE stop_id = ? ORDER BY id ASC', [stops[i].id]);
      stops[i].activities = activities;
    }

    res.json({ ...trip, stops });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching shared trip' });
  }
});

// Copy a shared trip to logged in user's profile
router.post('/public/trips/:shareId/copy', authenticateToken, async (req, res) => {
  try {
    const sourceTrip = await dbGet('SELECT * FROM trips WHERE share_id = ?', [req.params.shareId]);
    if (!sourceTrip) {
      return res.status(404).json({ message: 'Source trip not found' });
    }

    const newShareId = Math.random().toString(36).substring(2, 11);
    
    // Insert new trip copy
    const tripResult = await dbRun(
      'INSERT INTO trips (user_id, name, start_date, end_date, description, cover_image, budget_limit, share_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, sourceTrip.name + ' (Copy)', sourceTrip.start_date, sourceTrip.end_date, sourceTrip.description, sourceTrip.cover_image, sourceTrip.budget_limit, newShareId]
    );

    const newTripId = tripResult.id;

    // Get source stops
    const sourceStops = await dbAll('SELECT * FROM stops WHERE trip_id = ? ORDER BY order_index ASC', [sourceTrip.id]);
    for (const stop of sourceStops) {
      const stopResult = await dbRun(
        'INSERT INTO stops (trip_id, city_name, country, arrival_date, departure_date, order_index, cost_index, popularity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [newTripId, stop.city_name, stop.country, stop.arrival_date, stop.departure_date, stop.order_index, stop.cost_index, stop.popularity]
      );
      
      const newStopId = stopResult.id;
      
      // Get source activities
      const sourceActivities = await dbAll('SELECT * FROM activities WHERE stop_id = ?', [stop.id]);
      for (const act of sourceActivities) {
        await dbRun(
          'INSERT INTO activities (stop_id, name, category, cost, duration_hours, time_of_day, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [newStopId, act.name, act.category, act.cost, act.duration_hours, act.time_of_day, act.notes]
        );
      }
    }

    res.status(201).json({ id: newTripId, message: 'Trip copied successfully!' });
  } catch (error) {
    console.error('Copy trip error:', error);
    res.status(500).json({ message: 'Error copying trip' });
  }
});

// ---------------- ADMIN & ANALYTICS ----------------

router.get('/admin/stats', async (req, res) => {
  try {
    const totalUsers = await dbGet('SELECT COUNT(*) as count FROM users');
    const totalTrips = await dbGet('SELECT COUNT(*) as count FROM trips');
    const totalStops = await dbGet('SELECT COUNT(*) as count FROM stops');
    const totalActivities = await dbGet('SELECT COUNT(*) as count FROM activities');
    
    // Average budget
    const avgBudget = await dbGet('SELECT AVG(budget_limit) as avg FROM trips');
    
    // Top destinations (seeding + user stops)
    const topDestinations = await dbAll(`
      SELECT city_name as city, country, COUNT(*) as visit_count 
      FROM stops 
      GROUP BY city_name 
      ORDER BY visit_count DESC 
      LIMIT 5
    `);

    // Category cost distributions
    const costDistribution = await dbAll(`
      SELECT category, SUM(cost) as total_cost, COUNT(*) as count 
      FROM activities 
      GROUP BY category 
      ORDER BY total_cost DESC
    `);

    res.json({
      stats: {
        users: totalUsers.count,
        trips: totalTrips.count,
        stops: totalStops.count,
        activities: totalActivities.count,
        avgBudget: Math.round(avgBudget.avg || 0)
      },
      topDestinations,
      costDistribution
    });
  } catch (error) {
    res.status(500).json({ message: 'Error retrieving analytics data' });
  }
});

module.exports = router;
