const Notification = require('../models/Notification');

/**
 * Create a persisted notification and emit it over Socket.IO to the recipient.
 * Deduplicates identical notifications created for the same user+ride+type within 5 seconds.
 */
async function sendNotification(io, { userId, rideId = null, type = 'system', title, message, metadata = {} }) {
  if (!userId) return null;

  try {
    const fiveSecondsAgo = new Date(Date.now() - 5000);
    if (rideId) {
      const recent = await Notification.findOne({
        userId,
        rideId,
        type,
        createdAt: { $gte: fiveSecondsAgo },
      });
      if (recent) return recent.toJSON();
    }

    const doc = await Notification.create({
      userId,
      rideId,
      type,
      title,
      message,
      metadata,
    });

    const payload = doc.toJSON();
    if (io) {
      io.to(`user-${userId}`).emit('notification', payload);
    }
    return payload;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

module.exports = { sendNotification };
