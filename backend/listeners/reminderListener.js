const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const startTs = new Date().toISOString();
    console.log(
      `[REMINDER] start [${startTs}] Sending SMS for ${payload.appointmentNo} (${payload.doctorName}, ${payload.date}, ${payload.timeSlot})`
    );

    await delay(2000);

    const doneTs = new Date().toISOString();
    console.log(
      `[REMINDER] done [${doneTs}] SMS reminder sent for ${payload.appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
