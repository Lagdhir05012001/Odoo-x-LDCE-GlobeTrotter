const db = require('../config/db');

const normalizeDate = (value) => {
    if (!value) return null;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
};

const normalizeTime = (value) => {
    if (!value) return null;
    if (typeof value === 'string') {
        const match = value.match(/(?:T|\s)(\d{2}:\d{2})(?::(\d{2}))?/);
        if (match) return `${match[1]}:${match[2] || '00'}`;
        if (/^\d{2}:\d{2}(?::\d{2})?$/.test(value)) return value.length === 5 ? `${value}:00` : value;
    }
    return null;
};

// @route   GET /api/trips
// @desc    Get all trips for logged in user
// @access  Private
const getTrips = async (req, res) => {
    try {
        const [trips] = await db.execute(`
            SELECT t.*, t.cover_photo AS cover_photo_url, COUNT(ts.id) AS destination_count
            FROM Trips t
            LEFT JOIN itinerary_stops ts ON ts.trip_id = t.id
            WHERE t.user_id = ?
            GROUP BY t.id
            ORDER BY t.start_date ASC
        `, [req.user.id]);
        res.json(trips);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @route   GET /api/trips/dashboard-summary
// @desc    Get aggregate planning data for the dashboard
// @access  Private
const getDashboardSummary = async (req, res) => {
    try {
        const [summary] = await db.execute(`
            SELECT COUNT(DISTINCT t.id) AS trip_count,
                   COALESCE(SUM(ta.estimated_cost), 0) AS planned_budget,
                   COUNT(DISTINCT CASE WHEN t.start_date >= CURDATE() THEN t.id END) AS upcoming_trips
            FROM Trips t
            LEFT JOIN itinerary_stops ts ON ts.trip_id = t.id
            LEFT JOIN trip_activities ta ON ta.itinerary_stop_id = ts.id
            WHERE t.user_id = ?
        `, [req.user.id]);
        res.json(summary[0]);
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
        const { name, description, start_date, end_date, is_public } = req.body;
        const coverPhoto = req.file ? `/uploads/${req.file.filename}` : null;

        if (typeof name !== 'string' || name.trim().length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(start_date || '') || !/^\d{4}-\d{2}-\d{2}$/.test(end_date || '') || end_date < start_date) {
            return res.status(400).json({ message: 'Trip name and valid dates are required; end date cannot be earlier than start date' });
        }
        
        const [result] = await db.execute(
            'INSERT INTO Trips (user_id, name, description, start_date, end_date, cover_photo, is_public) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [req.user.id, name.trim(), description?.trim() || null, start_date, end_date, coverPhoto, is_public === 'true' || is_public === true]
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
            FROM itinerary_stops ts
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

const getPublicTrip = async (req, res) => {
    try {
        const [trips] = await db.execute('SELECT id, name, start_date, end_date, description, cover_photo, is_public FROM Trips WHERE id = ? AND is_public = TRUE', [req.params.id]);
        if (trips.length === 0) return res.status(404).json({ message: 'Public itinerary not found' });
        const trip = trips[0];
        const [stops] = await db.execute(`SELECT ts.*, c.name AS city_name, c.country FROM itinerary_stops ts JOIN Cities c ON ts.city_id = c.id WHERE ts.trip_id = ? ORDER BY ts.stop_order ASC`, [trip.id]);
        for (const stop of stops) {
            const [activities] = await db.execute(`SELECT ta.id, CONCAT_WS('T', ta.planned_date, ta.planned_time) AS scheduled_time, ta.estimated_cost AS actual_cost, a.name, a.description, a.type AS activity_type, a.image_url FROM trip_activities ta JOIN Activities a ON ta.activity_id = a.id WHERE ta.itinerary_stop_id = ? ORDER BY ta.activity_order ASC, ta.planned_time ASC`, [stop.id]);
            stop.activities = activities;
        }
        trip.stops = stops;
        res.json(trip);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

const copyTrip = async (req, res) => {
    const connection = await db.getConnection();
    try {
        const [trips] = await connection.execute('SELECT * FROM Trips WHERE id = ? AND is_public = TRUE', [req.params.id]);
        if (trips.length === 0) return res.status(404).json({ message: 'Public itinerary not found' });
        const source = trips[0];
        await connection.beginTransaction();
        const [created] = await connection.execute('INSERT INTO Trips (user_id, name, description, start_date, end_date, cover_photo, is_public) VALUES (?, ?, ?, ?, ?, ?, FALSE)', [req.user.id, `${source.name} (Copy)`, source.description, source.start_date, source.end_date, source.cover_photo]);
        const [stops] = await connection.execute('SELECT * FROM itinerary_stops WHERE trip_id = ? ORDER BY stop_order ASC', [source.id]);
        for (const stop of stops) {
            const [newStop] = await connection.execute('INSERT INTO itinerary_stops (trip_id, city_id, arrival_date, departure_date, stop_order) VALUES (?, ?, ?, ?, ?)', [created.insertId, stop.city_id, stop.arrival_date, stop.departure_date, stop.stop_order]);
            const [activities] = await connection.execute('SELECT activity_id, custom_name, planned_date, planned_time, estimated_cost, activity_order FROM trip_activities WHERE itinerary_stop_id = ?', [stop.id]);
            for (const activity of activities) await connection.execute('INSERT INTO trip_activities (itinerary_stop_id, activity_id, custom_name, planned_date, planned_time, estimated_cost, activity_order) VALUES (?, ?, ?, ?, ?, ?, ?)', [newStop.insertId, activity.activity_id, activity.custom_name, activity.planned_date, activity.planned_time, activity.estimated_cost, activity.activity_order]);
        }
        await connection.commit();
        res.status(201).json({ id: created.insertId, message: 'Trip copied successfully' });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Unable to copy itinerary' });
    } finally {
        connection.release();
    }
};

// @route   POST /api/trips/:id/stops
// @desc    Add a stop to a trip
// @access  Private
const addTripStop = async (req, res) => {
    try {
        const tripId = req.params.id;
        const { city_id, stop_order } = req.body;
        const arrivalDate = normalizeDate(req.body.arrival_date);
        const departureDate = normalizeDate(req.body.departure_date);
        
        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        if (!arrivalDate || !departureDate || departureDate < arrivalDate || arrivalDate < normalizeDate(trips[0].start_date) || departureDate > normalizeDate(trips[0].end_date)) {
            return res.status(400).json({ message: 'Stop dates must be within the trip dates and departure cannot be earlier than arrival' });
        }
        
        const [result] = await db.execute(
            'INSERT INTO itinerary_stops (trip_id, city_id, arrival_date, departure_date, stop_order) VALUES (?, ?, ?, ?, ?)',
            [tripId, city_id, arrivalDate, departureDate, stop_order]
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
            'UPDATE Trips SET name = ?, description = ?, start_date = ?, end_date = ?, cover_photo = ?, is_public = ? WHERE id = ?',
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

        await db.execute('DELETE FROM itinerary_stops WHERE id = ? AND trip_id = ?', [stopId, tripId]);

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
        const { stop_order } = req.body;
        const arrivalDate = normalizeDate(req.body.arrival_date);
        const departureDate = normalizeDate(req.body.departure_date);

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute(
            'UPDATE itinerary_stops SET arrival_date = ?, departure_date = ?, stop_order = ? WHERE id = ? AND trip_id = ?',
            [arrivalDate, departureDate, stop_order, stopId, tripId]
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
                COALESCE(a.type, 'Other') AS activity_type,
                SUM(COALESCE(ia.estimated_cost, a.cost, 0)) AS total_cost,
                COUNT(ia.id) AS activity_count
            FROM trip_activities ia
            JOIN Activities a ON ia.activity_id = a.id
            JOIN itinerary_stops ts ON ia.itinerary_stop_id = ts.id
            WHERE ts.trip_id = ?
            GROUP BY a.type
        `, [tripId]);

        // Get total stops and duration info
        const [stopStats] = await db.execute(`
            SELECT 
                COUNT(*) AS total_stops,
                COALESCE(SUM(DATEDIFF(departure_date, arrival_date) + 1), 0) AS total_days
            FROM itinerary_stops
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
                COALESCE(DATEDIFF(ts.departure_date, ts.arrival_date) + 1, 0) AS days,
                COALESCE(SUM(COALESCE(ia.estimated_cost, a.cost, 0)), 0) AS activities_cost
            FROM itinerary_stops ts
            JOIN Cities c ON ts.city_id = c.id
            LEFT JOIN trip_activities ia ON ia.itinerary_stop_id = ts.id
            LEFT JOIN Activities a ON ia.activity_id = a.id
            WHERE ts.trip_id = ?
            GROUP BY ts.id, c.name, c.country, c.cost_index, ts.arrival_date, ts.departure_date
            ORDER BY ts.stop_order ASC
        `, [tripId]);

        const [dailyCosts] = await db.execute(`
            SELECT COALESCE(ia.planned_date, ts.arrival_date) AS date,
                   COALESCE(SUM(COALESCE(ia.estimated_cost, a.cost, 0)), 0) AS daily_cost,
                   COUNT(ia.id) AS activity_count
            FROM itinerary_stops ts
            LEFT JOIN trip_activities ia ON ia.itinerary_stop_id = ts.id
            LEFT JOIN activities a ON a.id = ia.activity_id
            WHERE ts.trip_id = ?
            GROUP BY COALESCE(ia.planned_date, ts.arrival_date)
            ORDER BY date ASC
        `, [tripId]);

        const totalBudget = actualCosts.reduce((sum, cat) => sum + parseFloat(cat.total_cost || 0), 0);

        res.json({
            trip: trips[0],
            totalBudget: totalBudget.toFixed(2),
            byActivityType: actualCosts,
            perStopBreakdown: perStopCosts,
            dailyBreakdown: dailyCosts,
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
                SELECT ia.*, CONCAT_WS('T', ia.planned_date, ia.planned_time) AS scheduled_time, ia.estimated_cost AS actual_cost,
                       a.name, a.description, a.type AS activity_type, a.image_url
            FROM trip_activities ia
            JOIN Activities a ON ia.activity_id = a.id
            WHERE ia.itinerary_stop_id = ?
            ORDER BY ia.activity_order ASC, ia.planned_time ASC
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
        const { activity_id, actual_cost } = req.body;
        const plannedDate = normalizeDate(req.body.scheduled_time);
        const plannedTime = normalizeTime(req.body.scheduled_time);

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        const [result] = await db.execute(
            'INSERT INTO trip_activities (itinerary_stop_id, activity_id, planned_date, planned_time, estimated_cost) VALUES (?, ?, ?, ?, ?)',
            [stopId, activity_id, plannedDate, plannedTime, actual_cost || null]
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
        const { actual_cost } = req.body;
        const plannedDate = normalizeDate(req.body.scheduled_time);
        const plannedTime = normalizeTime(req.body.scheduled_time);

        // Verify trip belongs to user
        const [trips] = await db.execute('SELECT * FROM Trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
        if (trips.length === 0) {
            return res.status(404).json({ message: 'Trip not found or unauthorized' });
        }

        await db.execute(
            'UPDATE trip_activities SET planned_date = COALESCE(?, planned_date), planned_time = COALESCE(?, planned_time), estimated_cost = COALESCE(?, estimated_cost), activity_order = COALESCE(?, activity_order) WHERE id = ? AND itinerary_stop_id = ?',
            [plannedDate, plannedTime, actual_cost || null, req.body.activity_order ?? null, itineraryActivityId, stopId]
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

        await db.execute('DELETE FROM trip_activities WHERE id = ? AND itinerary_stop_id = ?', [itineraryActivityId, stopId]);

        res.json({ message: 'Itinerary activity removed successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getTrips,
    getDashboardSummary,
    createTrip,
    getTripById,
    getPublicTrip,
    copyTrip,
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
