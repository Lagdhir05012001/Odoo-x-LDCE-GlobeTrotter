const db = require('../config/db');

// @route   GET /api/cities
// @desc    Get all cities with activity count
// @access  Public
const getCities = async (req, res) => {
    try {
        const [cities] = await db.execute(`
            SELECT c.*, COUNT(a.id) AS activity_count
            FROM Cities c
            LEFT JOIN Activities a ON a.city_id = c.id
            GROUP BY c.id
            ORDER BY c.popularity_score DESC
        `);
        res.json(cities);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   GET /api/cities/:id
// @desc    Get single city by ID with its activities
// @access  Public
const getCityById = async (req, res) => {
    try {
        const [cities] = await db.execute('SELECT * FROM Cities WHERE id = ?', [req.params.id]);
        if (cities.length === 0) {
            return res.status(404).json({ message: 'City not found' });
        }

        const [activities] = await db.execute('SELECT * FROM Activities WHERE city_id = ?', [req.params.id]);

        res.json({ ...cities[0], activities });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   POST /api/cities
// @desc    Create a new city
// @access  Public
const createCity = async (req, res) => {
    try {
        const { name, country, description, image_url, cost_index, popularity_score, best_season, timezone, currency } = req.body;

        const [result] = await db.execute(
            'INSERT INTO Cities (name, country, description, image_url, cost_index, popularity_score, best_season, timezone, currency) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [name, country, description || null, image_url || null, cost_index || null, popularity_score || null, best_season || null, timezone || null, currency || null]
        );

        res.status(201).json({ id: result.insertId, message: 'City created successfully' });
    } catch (error) {
        console.error(error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'City already exists in this country' });
        }
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   PUT /api/cities/:id
// @desc    Update a city
// @access  Public
const updateCity = async (req, res) => {
    try {
        const { name, country, description, image_url, cost_index, popularity_score, best_season, timezone, currency } = req.body;

        const [cities] = await db.execute('SELECT * FROM Cities WHERE id = ?', [req.params.id]);
        if (cities.length === 0) {
            return res.status(404).json({ message: 'City not found' });
        }

        await db.execute(
            'UPDATE Cities SET name = ?, country = ?, description = ?, image_url = ?, cost_index = ?, popularity_score = ?, best_season = ?, timezone = ?, currency = ? WHERE id = ?',
            [name, country, description || null, image_url || null, cost_index || null, popularity_score || null, best_season || null, timezone || null, currency || null, req.params.id]
        );

        res.json({ message: 'City updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   DELETE /api/cities/:id
// @desc    Delete a city (will cascade delete its activities)
// @access  Public
const deleteCity = async (req, res) => {
    try {
        const [cities] = await db.execute('SELECT * FROM Cities WHERE id = ?', [req.params.id]);
        if (cities.length === 0) {
            return res.status(404).json({ message: 'City not found' });
        }

        // Check if any trip stops reference this city
        const [stops] = await db.execute('SELECT COUNT(*) AS count FROM TripStops WHERE city_id = ?', [req.params.id]);
        if (stops[0].count > 0) {
            return res.status(400).json({ message: 'Cannot delete city — it is used in trip stops. Remove those stops first.' });
        }

        await db.execute('DELETE FROM Cities WHERE id = ?', [req.params.id]);
        res.json({ message: 'City deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getCities,
    getCityById,
    createCity,
    updateCity,
    deleteCity
};
