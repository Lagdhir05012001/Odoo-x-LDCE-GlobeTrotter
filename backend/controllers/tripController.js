const db = require('../config/db');

// @route   GET /api/trips
// @desc    Get all trips for logged in user
// @access  Private
const getTrips = async (req, res) => {
    try {
        const [trips] = await db.execute('SELECT * FROM Trips WHERE user_id = ?', [req.user.id]);
        res.json(trips);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   POST /api/trips
// @desc    Create a new trip
// @access  Private
const createTrip = async (req, res) => {
    try {
        const { name, description, start_date, end_date, cover_photo_url, is_public } = req.body;
        
        const [result] = await db.execute(
            'INSERT INTO Trips (user_id, name, description, start_date, end_date, cover_photo_url, is_public) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [req.user.id, name, description, start_date, end_date, cover_photo_url || null, is_public || false]
        );
        
        res.status(201).json({ id: result.insertId, message: 'Trip created successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   GET /api/trips/:id
// @desc    Get single trip by ID (with stops)
// @access  Private
const getTripById = async (req, res) => {
    try {
        const tripId = req.params.id;
        
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found' });
        }
        
        const trip = trips[0];
        
        // Get stops for this trip
        const [stops] = await db.execute(`
            SELECT ts.*, c.name as city_name, c.country 
            FROM TripStops ts 
            JOIN Cities c ON ts.city_id = c.id 
            WHERE ts.trip_id = ? 
            ORDER BY ts.stop_order ASC
        `, [tripId]);
        
        trip.stops = stops;
        
        res.json(trip);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   POST /api/trips/:id/stops
// @desc    Add a stop to a trip
// @access  Private
const addTripStop = async (req, res) => {
    try {
        const tripId = req.params.id;
        const { city_id, arrival_date, departure_date, stop_order } = req.body;
        
        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }
        
        const [result] = await db.execute(
            'INSERT INTO TripStops (trip_id, city_id, arrival_date, departure_date, stop_order) VALUES (?, ?, ?, ?, ?)',
            [tripId, city_id, arrival_date, departure_date, stop_order]
        );
        
        res.status(201).json({ id: result.insertId, message: 'Stop added successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   PUT /api/trips/:id
// @desc    Update a trip
// @access  Private
const updateTrip = async (req, res) => {
    try {
        const tripId = req.params.id;
        const { name, description, start_date, end_date, cover_photo_url, is_public } = req.body;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute(
            'UPDATE Trips SET name = ?, description = ?, start_date = ?, end_date = ?, cover_photo_url = ?, is_public = ? WHERE id = ?',
            [name, description, start_date, end_date, cover_photo_url || null, is_public || false, tripId]
        );

        res.json({ message: 'Trip updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   DELETE /api/trips/:id
// @desc    Delete a trip
// @access  Private
const deleteTrip = async (req, res) => {
    try {
        const tripId = req.params.id;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute('DELETE FROM Trips WHERE id = ?', [tripId]);

        res.json({ message: 'Trip deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   DELETE /api/trips/:id/stops/:stopId
// @desc    Delete a stop from a trip
// @access  Private
const deleteTripStop = async (req, res) => {
    try {
        const tripId = req.params.id;
        const stopId = req.params.stopId;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute('DELETE FROM TripStops WHERE id = ? AND trip_id = ?', [stopId, tripId]);

        res.json({ message: 'Trip stop deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   PUT /api/trips/:id/stops/:stopId
// @desc    Update a stop in a trip
// @access  Private
const updateTripStop = async (req, res) => {
    try {
        const tripId = req.params.id;
        const stopId = req.params.stopId;
        const { arrival_date, departure_date, stop_order } = req.body;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute(
            'UPDATE TripStops SET arrival_date = ?, departure_date = ?, stop_order = ? WHERE id = ? AND trip_id = ?',
            [arrival_date, departure_date, stop_order, stopId, tripId]
        );

        res.json({ message: 'Trip stop updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   GET /api/trips/:id/budget
// @desc    Get aggregated budget breakdown for a trip (actual costs + estimated costs)
// @access  Private
const getBudget = async (req, res) => {
    try {
        const tripId = req.params.id;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        // Get total actual costs per activity type (from ItineraryActivities)
        const [actualCosts] = await db.execute(`
            SELECT 
                a.activity_type,
                SUM(COALESCE(ia.actual_cost, a.estimated_cost)) AS total_cost,
                COUNT(ia.id) AS activity_count
            FROM ItineraryActivities ia
            JOIN Activities a ON ia.activity_id = a.id
            JOIN TripStops ts ON ia.trip_stop_id = ts.id
            WHERE ts.trip_id = ?
            GROUP BY a.activity_type
        `, [tripId]);

        // Get total stops and duration info
        const [stopStats] = await db.execute(`
            SELECT 
                COUNT(*) AS total_stops,
                SUM(DATEDIFF(departure_date, arrival_date)) AS total_days
            FROM TripStops
            WHERE trip_id = ?
        `, [tripId]);

        // Get per-stop cost breakdown
        const [perStopCosts] = await db.execute(`
            SELECT 
                c.name AS city_name,
                c.country,
                c.cost_index,
                ts.arrival_date,
                ts.departure_date,
                DATEDIFF(ts.departure_date, ts.arrival_date) AS days,
                COALESCE(SUM(COALESCE(ia.actual_cost, a.estimated_cost)), 0) AS activities_cost
            FROM TripStops ts
            JOIN Cities c ON ts.city_id = c.id
            LEFT JOIN ItineraryActivities ia ON ia.trip_stop_id = ts.id
            LEFT JOIN Activities a ON ia.activity_id = a.id
            WHERE ts.trip_id = ?
            GROUP BY ts.id, c.name, c.country, c.cost_index, ts.arrival_date, ts.departure_date
            ORDER BY ts.stop_order ASC
        `, [tripId]);

        const totalBudget = actualCosts.reduce((sum, cat) => sum + parseFloat(cat.total_cost || 0), 0);

        res.json({
            trip: trips[0],
            totalBudget: totalBudget.toFixed(2),
            byActivityType: actualCosts,
            perStopBreakdown: perStopCosts,
            stats: stopStats[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all activities for a specific trip stop
// @access  Private
const getItineraryActivities = async (req, res) => {
    try {
        const tripId = req.params.id;
        const stopId = req.params.stopId;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        const [activities] = await db.execute(`
            SELECT ia.*, a.name, a.description, a.activity_type, a.image_url 
            FROM ItineraryActivities ia
            JOIN Activities a ON ia.activity_id = a.id
            WHERE ia.trip_stop_id = ?
            ORDER BY ia.scheduled_time ASC
        `, [stopId]);

        res.json(activities);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   POST /api/trips/:id/stops/:stopId/activities
// @desc    Add an activity to a trip stop
// @access  Private
const addItineraryActivity = async (req, res) => {
    try {
        const tripId = req.params.id;
        const stopId = req.params.stopId;
        const { activity_id, scheduled_time, actual_cost } = req.body;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        const [result] = await db.execute(
            'INSERT INTO ItineraryActivities (trip_stop_id, activity_id, scheduled_time, actual_cost) VALUES (?, ?, ?, ?)',
            [stopId, activity_id, scheduled_time || null, actual_cost || null]
        );

        res.status(201).json({ id: result.insertId, message: 'Activity added to itinerary successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   PUT /api/trips/:id/stops/:stopId/activities/:activityId
// @desc    Update an itinerary activity
// @access  Private
const updateItineraryActivity = async (req, res) => {
    try {
        const tripId = req.params.id;
        const stopId = req.params.stopId;
        const itineraryActivityId = req.params.activityId;
        const { scheduled_time, actual_cost } = req.body;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute(
            'UPDATE ItineraryActivities SET scheduled_time = ?, actual_cost = ? WHERE id = ? AND trip_stop_id = ?',
            [scheduled_time || null, actual_cost || null, itineraryActivityId, stopId]
        );

        res.json({ message: 'Itinerary activity updated successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   DELETE /api/trips/:id/stops/:stopId/activities/:activityId
// @desc    Remove an activity from an itinerary
// @access  Private
const deleteItineraryActivity = async (req, res) => {
    try {
        const tripId = req.params.id;
        const stopId = req.params.stopId;
        const itineraryActivityId = req.params.activityId;

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute('DELETE FROM ItineraryActivities WHERE id = ? AND trip_stop_id = ?', [itineraryActivityId, stopId]);

        res.json({ message: 'Itinerary activity removed successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getTrips,
    createTrip,
    getTripById,
    updateTrip,
    deleteTrip,
    getBudget,
    addTripStop,
    updateTripStop,
    deleteTripStop,
    getItineraryActivities,
    addItineraryActivity,
    updateItineraryActivity,
    deleteItineraryActivity
};
