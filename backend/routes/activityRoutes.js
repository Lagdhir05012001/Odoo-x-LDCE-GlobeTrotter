const express = require('express');
const router = express.Router();
const { getActivities, getActivityById, createActivity, updateActivity, deleteActivity, getActivityTypes } = require('../controllers/activityController');

// GET /api/activities/types must come BEFORE /:id
router.route('/types')
    .get(getActivityTypes);

router.route('/')
    .get(getActivities)
    .post(createActivity);

router.route('/:id')
    .get(getActivityById)
    .put(updateActivity)
    .delete(deleteActivity);

module.exports = router;
