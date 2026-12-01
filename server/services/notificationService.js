const Notification = require('../models/Notification');
const User = require('../models/User');

// Sends an in-app notification to the patient's login account (if the patient has one).
// Messages are deliberately short and contain no clinical details.
async function notifyPatient(patientId, title, message) {
  try {
    const account = await User.findOne({ patientProfile: patientId, isActive: true });
    if (!account) return;
    await Notification.create({ user: account._id, title, message });
  } catch (error) {
    console.error('Notification failed:', error.message);
  }
}

module.exports = { notifyPatient };
