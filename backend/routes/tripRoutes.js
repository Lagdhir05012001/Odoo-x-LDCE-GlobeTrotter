const express = require('express');
const router = express.Router();
const { 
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
} = require('../controllers/tripController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
    .get(protect, getTrips)
    .post(protect, createTrip);

router.route('/:id')
    .get(protect, getTripById)
    .put(protect, updateTrip)
    .delete(protect, deleteTrip);

router.route('/:id/budget')
    .get(protect, getBudget);

router.route('/:id/stops')
    .post(protect, addTripStop);

router.route('/:id/stops/:stopId')
    .put(protect, updateTripStop)
    .delete(protect, deleteTripStop);

router.route('/:id/stops/:stopId/activities')
    .get(protect, getItineraryActivities)
    .post(protect, addItineraryActivity);

router.route('/:id/stops/:stopId/activities/:activityId')
    .put(protect, updateItineraryActivity)
    .delete(protect, deleteItineraryActivity);

module.exports = router;
