export default function DoctorPanel() {
  return (
    <div className="page-container">
      <div className="form-card">
        <h2>Doctor Panel</h2>
        <p>
          Welcome to the MediSlot Doctor Workspace. Use this panel to manage patient
          check-ins, move appointments forward (booked → checked-in → in-consultation →
          completed), and toggle doctor availability.
        </p>
        <div className="placeholder-box">
          <p>Status update controls placeholder — ready for clinic queue integration.</p>
        </div>
      </div>
    </div>
  );
}
