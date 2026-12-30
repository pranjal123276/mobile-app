const express = require('express');
const { getDashboard, getAnalytics } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);

module.exports = router;
