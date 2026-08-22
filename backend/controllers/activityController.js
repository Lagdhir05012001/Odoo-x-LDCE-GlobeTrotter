const db = require('../config/db');

// @route   GET /api/activities
// @desc    Get all activities (optionally filter by city_id or activity_type)
// @access  Public
const getActivities = async (req, res) => {
    try {
        const { city_id, activity_type } = req.query;
        let query = `
            SELECT a.*, c.name AS city_name, c.country 
            FROM Activities a
            JOIN Cities c ON a.city_id = c.id
        `;
        let conditions = [];
        let params = [];

        if (city_id) {
            conditions.push('a.city_id = ?');
            params.push(city_id);
        }
        if (activity_type) {
            conditions.push('a.activity_type = ?');
            params.push(activity_type);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY a.rating DESC, a.name ASC';

        const [activities] = await db.execute(query, params);
        res.json(activities);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   GET /api/activities/:id
// @desc    Get single activity by ID
// @access  Public
const getActivityById = async (req, res) => {
    try {
        const [activities] = await db.execute(`
            SELECT a.*, c.name AS city_name, c.country
            FROM Activities a
            JOIN Cities c ON a.city_id = c.id
            WHERE a.id = ?
        `, [req.params.id]);

        if (activities.length === 0) {
            return res.status(404).json({ message: 'Activity not found' });
        }

        res.json(activities[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   POST /api/activities
// @desc    Create a new activity
// @access  Public
const createActivity = async (req, res) => {
    try {
        const { city_id, name, description, activity_type, estimated_cost, duration_minutes, image_url, rating } = req.body;

        // Verify city exists
        const [cities] = await db.execute('SELECT id FROM Cities WHERE id = ?', [city_id]);
        if (cities.length === 0) {
            return res.status(400).json({ message: 'City not found' });
        }

        const [result] = await db.execute(
            'INSERT INTO Activities (city_id, name, description, activity_type, estimated_cost, duration_minutes, image_url, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [city_id, name, description || null, activity_type || null, estimated_cost || null, duration_minutes || null, image_url || null, rating || null]
        );

        res.status(201).json({ id: result.insertId, message: 'Activity created successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   PUT /api/activities/:id
// @desc    Update an activity
// @access  Public
const updateActivity = async (req, res) => {
    try {
        const { city_id, name, description, activity_type, estimated_cost, duration_minutes, image_url, rating } = req.body;

        const [activities] = await db.execute('SELECT * FROM Activities WHERE id = ?', [req.params.id]);
        if (activities.length === 0) {
            return res.status(404).json({ message: 'Activity not found' });
        }

        await db.execute(
            'UPDATE Activities SET city_id = ?, name = ?, description = ?, activity_type = ?, estimated_cost = ?, duration_minutes = ?, image_url = ?, rating = ? WHERE id = ?',
            [city_id, name, description || null, activity_type || null, estimated_cost || null, duration_minutes || null, image_url || null, rating || null, req.params.id]
        );

        res.json({ message: 'Activity updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   DELETE /api/activities/:id
// @desc    Delete an activity
// @access  Public
const deleteActivity = async (req, res) => {
    try {
        const [activities] = await db.execute('SELECT * FROM Activities WHERE id = ?', [req.params.id]);
        if (activities.length === 0) {
            return res.status(404).json({ message: 'Activity not found' });
        }

        await db.execute('DELETE FROM Activities WHERE id = ?', [req.params.id]);
        res.json({ message: 'Activity deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   GET /api/activities/types
// @desc    Get all unique activity types
// @access  Public
const getActivityTypes = async (req, res) => {
    try {
        const [types] = await db.execute('SELECT DISTINCT activity_type FROM Activities WHERE activity_type IS NOT NULL ORDER BY activity_type');
        res.json(types.map(t => t.activity_type));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getActivities,
    getActivityById,
    createActivity,
    updateActivity,
    deleteActivity,
    getActivityTypes
};
