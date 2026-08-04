const DataService = require('../services/dataService');

// @desc    Get all audit logs
// @route   GET /api/audit-logs
// @access  Private (Fleet Manager)
exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await DataService.find('AuditLog', {}, { sort: { timestamp: -1 } });
    
    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve audit log timeline',
      error: err.message
    });
  }
};
