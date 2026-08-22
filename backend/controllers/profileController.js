const db = require('../config/db');

const getProfile = async (req, res) => {
  try {
    const [users] = await db.execute('SELECT id, name, email, profile_photo, language_preference, role FROM Users WHERE id = ?', [req.user.id]);
    if (!users.length) return res.status(404).json({ message: 'Profile not found' });
    const [saved] = await db.execute('SELECT c.* FROM user_saved_destinations s JOIN Cities c ON c.id = s.city_id WHERE s.user_id = ? ORDER BY s.created_at DESC', [req.user.id]);
    res.json({ user: users[0], savedDestinations: saved });
  } catch (error) { console.error(error); res.status(500).json({ message: 'Unable to load profile' }); }
};

const updateProfile = async (req, res) => {
  try {
    const { name, email, language_preference } = req.body;
    if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '')) return res.status(400).json({ message: 'Name and a valid email are required' });
    const photo = req.file ? `/uploads/${req.file.filename}` : null;
    await db.execute('UPDATE Users SET name = ?, email = ?, language_preference = ?, profile_photo = COALESCE(?, profile_photo) WHERE id = ?', [name.trim(), email.trim().toLowerCase(), language_preference || 'English', photo, req.user.id]);
    const [users] = await db.execute('SELECT id, name, email, profile_photo, language_preference, role FROM Users WHERE id = ?', [req.user.id]);
    res.json(users[0]);
  } catch (error) { console.error(error); res.status(error.code === 'ER_DUP_ENTRY' ? 400 : 500).json({ message: error.code === 'ER_DUP_ENTRY' ? 'Email is already in use' : 'Unable to update profile' }); }
};

const deleteAccount = async (req, res) => {
  try { await db.execute('DELETE FROM Users WHERE id = ?', [req.user.id]); res.json({ message: 'Account deleted' }); }
  catch (error) { console.error(error); res.status(500).json({ message: 'Unable to delete account' }); }
};

const removeSavedDestination = async (req, res) => {
  try { await db.execute('DELETE FROM user_saved_destinations WHERE user_id = ? AND city_id = ?', [req.user.id, req.params.cityId]); res.json({ message: 'Destination removed' }); }
  catch (error) { console.error(error); res.status(500).json({ message: 'Unable to remove destination' }); }
};

const saveDestination = async (req, res) => {
  try {
    const [cities] = await db.execute('SELECT id FROM cities WHERE id = ?', [req.body.city_id]);
    if (!cities.length) return res.status(404).json({ message: 'Destination not found' });
    await db.execute('INSERT IGNORE INTO user_saved_destinations (user_id, city_id) VALUES (?, ?)', [req.user.id, req.body.city_id]);
    const [saved] = await db.execute('SELECT c.* FROM cities c WHERE c.id = ?', [req.body.city_id]);
    res.status(201).json(saved[0]);
  } catch (error) { console.error(error); res.status(500).json({ message: 'Unable to save destination' }); }
};

module.exports = { getProfile, updateProfile, deleteAccount, removeSavedDestination, saveDestination };
