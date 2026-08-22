const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const { 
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
} = require('../controllers/tripController');
const { protect, userOnly } = require('../middleware/authMiddleware');

const upload = multer({
    storage: multer.diskStorage({
        destination: path.join(__dirname, '../uploads'),
        filename: (req, file, callback) => {
            const extension = path.extname(file.originalname).toLowerCase();
            callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) callback(null, true);
        else callback(new Error('Cover photo must be a JPG, PNG, or WebP image'));
    }
});

router.route('/')
    .get(protect, userOnly, getTrips)
    .post(protect, userOnly, upload.single('cover_photo'), createTrip);

router.get('/dashboard-summary', protect, userOnly, getDashboardSummary);
router.get('/public/:id', getPublicTrip);

router.route('/:id')
    .get(protect, userOnly, getTripById)
    .put(protect, userOnly, updateTrip)
    .delete(protect, userOnly, deleteTrip);

router.post('/:id/copy', protect, userOnly, copyTrip);

router.route('/:id/budget')
    .get(protect, userOnly, getBudget);

router.route('/:id/stops')
    .post(protect, userOnly, addTripStop);

router.route('/:id/stops/:stopId')
    .put(protect, userOnly, updateTripStop)
    .delete(protect, userOnly, deleteTripStop);

router.route('/:id/stops/:stopId/activities')
    .get(protect, userOnly, getItineraryActivities)
    .post(protect, userOnly, addItineraryActivity);

router.route('/:id/stops/:stopId/activities/:activityId')
    .put(protect, userOnly, updateItineraryActivity)
    .delete(protect, userOnly, deleteItineraryActivity);

module.exports = router;
