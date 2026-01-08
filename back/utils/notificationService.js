const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Send a notification to a user
 * @param {Object} notificationData - The notification data
 * @param {string} notificationData.recipientID - ID of the user receiving the notification
 * @param {string} notificationData.recipientUsername - Username of the recipient
 * @param {string} notificationData.type - Type of notification ('new_report' or 'report_action')
 * @param {string} notificationData.title - Title of the notification
 * @param {string} notificationData.message - Message content
 * @param {Object} notificationData.data - Additional data for the notification
 * @param {Object} io - Socket.io instance for real-time notifications
 * @param {Map} onlineUsers - Map of online users (userId -> socketId)
 * @returns {Promise<Object>} - The saved notification
 */
const sendNotification = async (notificationData, io, onlineUsers = null) => {
    try {
        const notification = new Notification(notificationData);
        const savedNotification = await notification.save();
        
        // Send real-time notification via WebSocket to specific user if they're online
        if (io && onlineUsers) {
            const userSocketId = onlineUsers.get(notificationData.recipientID);
            if (userSocketId) {
                io.to(userSocketId).emit('notification:new', savedNotification);
            }
        }
        
        return savedNotification;
    } catch (error) {
        console.error('Error sending notification:', error);
        throw error;
    }
};

/**
 * Send notification to all admin users
 * @param {Object} notificationData - The notification data (without recipientID and recipientUsername)
 * @param {Object} io - Socket.io instance
 * @param {Map} onlineUsers - Map of online users (userId -> socketId)
 * @returns {Promise<Array>} - Array of saved notifications
 */
const sendNotificationToAdmins = async (notificationData, io, onlineUsers = null) => {
    try {
        // Find all admin users (role !== "1")
        const adminUsers = await User.find({ role: { $ne: "1" } });
        
        const notifications = [];
        for (const admin of adminUsers) {
            const adminNotification = {
                ...notificationData,
                recipientID: admin._id.toString(),
                recipientUsername: admin.username
            };
            
            const notification = new Notification(adminNotification);
            const savedNotification = await notification.save();
            notifications.push(savedNotification);
            
            // Send notification to specific admin if they're online
            if (io && onlineUsers) {
                const adminSocketId = onlineUsers.get(admin._id.toString());
                console.log(`Admin ${admin.username} (${admin._id}) socket ID:`, adminSocketId);
                if (adminSocketId) {
                    console.log(`Sending notification to admin ${admin.username} via socket ${adminSocketId}`);
                    io.to(adminSocketId).emit('notification:new', savedNotification);
                } else {
                    console.log(`Admin ${admin.username} is not online`);
                }
            }
        }
        
        // Send special admin report event to all connected users (admins will filter on frontend)
        if (io) {
            console.log('Broadcasting admin:newReport event to all users:', notificationData.data);
            io.emit('admin:newReport', notificationData.data);
        }
        
        return notifications;
    } catch (error) {
        console.error('Error sending notifications to admins:', error);
        throw error;
    }
};

module.exports = {
    sendNotification,
    sendNotificationToAdmins
};
