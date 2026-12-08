const mongoose = require('mongoose');
const { ALLOWED_SLOTS } = require('../models/Appointment');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Invalid or missing doctorId' });
  }

  if (!date) {
    return res.status(400).json({ success: false, message: 'Date is required' });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ success: false, message: 'Invalid date format' });
  }

  // Compare normalized UTC midnight dates so today's date is valid
  const bookingDay = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  );
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  if (bookingDay < todayUtc) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past' });
  }

  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_SLOTS.join(', ')}`,
    });
  }

  const resolvedVisitType = visitType || 'in-person';
  if (!['in-person', 'video'].includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be in-person or video',
    });
  }

  next();
};

module.exports = validateAppointment;
