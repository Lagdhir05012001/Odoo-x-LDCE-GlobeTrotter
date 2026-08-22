const express = require('express');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { getAnalytics, updateUserRole, deleteUser } = require('../controllers/adminController');

const router = express.Router();
router.use(protect, adminOnly);
router.get('/analytics', getAnalytics);
router.patch('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);
module.exports = router;
