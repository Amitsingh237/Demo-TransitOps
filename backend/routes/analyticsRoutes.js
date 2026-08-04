const express = require('express');
const router = express.Router();
const { getDashboardKPIs, getChartsData } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.get('/kpis', protect, getDashboardKPIs);
router.get('/charts', protect, getChartsData);

module.exports = router;
