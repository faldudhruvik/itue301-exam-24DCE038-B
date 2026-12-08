import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookedNo, setBookedNo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (res.ok && data.doctors) {
          setDoctors(data.doctors);
          const firstAvailable = data.doctors.find((d) => d.isAvailable) || data.doctors[0];
          if (firstAvailable) setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        setError('Failed to load doctors list');
      } finally {
        setLoadingDoctors(false);
      }
    };
    fetchDoctors();
  }, []);

  // Derive payable fee during render from selected doctor and visitType (no separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Booking failed');
      }
      setBookedNo(data.appointment.appointmentNo);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Book an Appointment</h2>
        {loadingDoctors ? (
          <p>Loading doctors...</p>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            <label>
              Select Doctor
              <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Date
              <input
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            <label>
              Time Slot
              <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Visit Type
              <select value={visitType} onChange={(e) => setVisitType(e.target.value)} required>
                <option value="in-person">In-Person</option>
                <option value="video">Video (20% discount)</option>
              </select>
            </label>

            <div className="fee-preview">
              <strong>Payable fee: ₹{payableFee}</strong>
            </div>

            {error && <p className="alert-error">{error}</p>}
            {bookedNo && (
              <p className="alert-success">
                Appointment confirmed! Your Appointment No: <strong>{bookedNo}</strong>
              </p>
            )}

            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
