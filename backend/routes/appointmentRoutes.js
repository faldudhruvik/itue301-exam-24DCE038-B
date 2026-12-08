const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

// POST /api/v1/appointments (Patient only)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;

      const doctor = await Doctor.findById(doctorId);
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: 'Selected doctor does not exist or is currently unavailable',
        });
      }

      // Normalize date to midnight UTC so two bookings for the same day compare equal
      const parsed = new Date(date);
      const normalizedDate = new Date(
        Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
      );

      const existing = await Appointment.findOne({
        doctorId,
        date: normalizedDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'This doctor is already booked for the selected date and time slot',
        });
      }

      // Compute fee on server, ignoring any fee sent by client
      const computedFee =
        visitType === 'video'
          ? Math.round(doctor.consultationFee * 0.8)
          : doctor.consultationFee;

      const randomDigits = Math.floor(100 + Math.random() * 900);
      const appointmentNo = `MS${Date.now()}${randomDigits}`;

      const appointment = await Appointment.create({
        appointmentNo,
        patientId: req.user.id,
        doctorId: doctor._id,
        date: normalizedDate,
        timeSlot,
        visitType,
        fee: computedFee,
        status: 'booked',
      });

      await appointment.populate('doctorId', 'name specialization');

      // Emit event asynchronously; do not wait for reminder to finish
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: normalizedDate.toISOString().slice(0, 10),
        timeSlot: appointment.timeSlot,
      });

      return res.status(201).json({
        success: true,
        message: 'Appointment booked successfully',
        appointment,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/appointments/my (Patient only)
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel (Owner only)
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to cancel another patient\'s appointment',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status (Doctor only - forward-only)
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Appointment with status '${appointment.status}' cannot be advanced further`,
      });
    }

    const requestedStatus = req.body && req.body.status;
    if (requestedStatus && requestedStatus !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Next allowed status is '${expectedNext}'`,
      });
    }

    appointment.status = expectedNext;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${expectedNext}'`,
      appointment,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
