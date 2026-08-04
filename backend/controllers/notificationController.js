const DataService = require('../services/dataService');

// @desc    Get all system notifications
// @route   GET /api/notifications
// @access  Private
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await DataService.find('Notification', {}, { sort: { date: -1 } });
    
    res.json({
      success: true,
      count: notifications.length,
      notifications
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve notifications',
      error: err.message
    });
  }
};

// @desc    Mark notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
exports.markAsRead = async (req, res) => {
  try {
    const notification = await DataService.findById('Notification', req.params.id);
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    const updatedNotification = await DataService.findByIdAndUpdate('Notification', req.params.id, {
      read: true
    }, { new: true });

    res.json({
      success: true,
      notification: updatedNotification
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to update notification',
      error: err.message
    });
  }
};
