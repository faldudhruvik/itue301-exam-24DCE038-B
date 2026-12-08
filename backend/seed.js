require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    await Doctor.deleteMany({});

    const doctors = await Doctor.insertMany([
      {
        name: 'Dr. Aarav Patel',
        specialization: 'Cardiologist',
        consultationFee: 500,
        isAvailable: true,
      },
      {
        name: 'Dr. Meera Shah',
        specialization: 'Dermatologist',
        consultationFee: 400,
        isAvailable: true,
      },
      {
        name: 'Dr. Rohan Desai',
        specialization: 'Orthopedic',
        consultationFee: 600,
        isAvailable: true,
      },
      {
        name: 'Dr. Kavita Mehta',
        specialization: 'Pediatrician',
        consultationFee: 350,
        isAvailable: false,
      },
    ]);

    console.log(`Seeded ${doctors.length} doctors (including 1 unavailable).`);

    // Ensure sample patient and doctor accounts exist for quick testing
    const hashedPassword = await bcrypt.hash('password123', 10);

    await User.findOneAndUpdate(
      { email: 'patient@medislot.com' },
      {
        name: 'Rajesh Kumar',
        email: 'patient@medislot.com',
        password: hashedPassword,
        phone: '9876543210',
        role: 'patient',
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: 'doctor@medislot.com' },
      {
        name: 'Dr. Aarav Patel',
        email: 'doctor@medislot.com',
        password: hashedPassword,
        phone: '9876543211',
        role: 'doctor',
      },
      { upsert: true, new: true }
    );

    console.log('Seeded demo accounts:');
    console.log('  Patient: patient@medislot.com / password123');
    console.log('  Doctor:  doctor@medislot.com  / password123');
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
}

seed();
