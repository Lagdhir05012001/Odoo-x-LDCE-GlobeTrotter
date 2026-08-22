const db = require('../config/db');

const getAnalytics = async (req, res) => {
  try {
    const [[users]] = await db.query('SELECT COUNT(*) AS total_users, COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) AS new_users_30d FROM users');
    const [[trips]] = await db.query('SELECT COUNT(*) AS total_trips, COUNT(CASE WHEN is_public = TRUE THEN 1 END) AS public_trips FROM trips');
    const [[engagement]] = await db.query(`SELECT COUNT(DISTINCT t.user_id) AS active_users, COALESCE(AVG(user_trip_counts.trip_count), 0) AS average_trips_per_user, (SELECT COUNT(*) FROM itinerary_stops) AS total_stops, (SELECT COUNT(*) FROM trip_activities) AS total_activities FROM trips t JOIN (SELECT user_id, COUNT(*) AS trip_count FROM trips GROUP BY user_id) user_trip_counts ON user_trip_counts.user_id = t.user_id`);
    const [tripTrend] = await db.query(`SELECT DATE(created_at) AS date, COUNT(*) AS trips FROM trips WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(created_at) ORDER BY date ASC`);
    const [cities] = await db.query(`SELECT c.name, c.country, COUNT(s.id) AS stops FROM cities c LEFT JOIN itinerary_stops s ON s.city_id = c.id GROUP BY c.id ORDER BY stops DESC, c.name ASC LIMIT 5`);
    const [activities] = await db.query(`SELECT a.name, a.type, COUNT(ta.id) AS bookings FROM activities a LEFT JOIN trip_activities ta ON ta.activity_id = a.id GROUP BY a.id ORDER BY bookings DESC, a.name ASC LIMIT 5`);
    const [recentUsers] = await db.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 10');
    res.json({ users, trips, engagement, tripTrend, popularCities: cities, popularActivities: activities, recentUsers });
  } catch (error) { console.error(error); res.status(500).json({ message: 'Unable to load analytics' }); }
};

const updateUserRole = async (req, res) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) return res.status(400).json({ message: 'You cannot change your own role' });
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    await db.execute('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    res.json({ message: 'User role updated' });
  } catch (error) { console.error(error); res.status(500).json({ message: 'Unable to update user role' }); }
};

const deleteUser = async (req, res) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) return res.status(400).json({ message: 'You cannot delete your own account here' });
    const [result] = await db.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (error) { console.error(error); res.status(500).json({ message: 'Unable to delete user' }); }
};

module.exports = { getAnalytics, updateUserRole, deleteUser };
