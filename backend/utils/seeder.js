const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const DataService = require('../services/dataService');

// Require and register models
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Trip = require('../models/Trip');
const Maintenance = require('../models/Maintenance');
const FuelLog = require('../models/FuelLog');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

// Load environment variables
dotenv.config();

const seedData = async () => {
  // 1. Initialize DB Connection
  await connectDB();

  console.log('Clearing database tables...');
  
  // Clean up all collections
  const collections = ['User', 'Vehicle', 'Driver', 'Trip', 'Maintenance', 'FuelLog', 'Expense', 'Notification', 'AuditLog'];
  
  if (!global.useLocalMockDB) {
    const mongoose = require('mongoose');
    for (let col of collections) {
      const Model = mongoose.model(col);
      await Model.deleteMany({});
    }
  } else {
    // Empty JSON database
    const fs = require('fs');
    const path = require('path');
    const MOCK_FILE_PATH = path.join(__dirname, '../data/db_mock.json');
    const dir = path.dirname(MOCK_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(MOCK_FILE_PATH, JSON.stringify({
      users: [],
      vehicles: [],
      drivers: [],
      trips: [],
      maintenances: [],
      fuellogs: [],
      expenses: [],
      notifications: [],
      auditlogs: []
    }, null, 2));
  }

  console.log('Seeding authentication profiles...');

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('password123', salt);

  const users = [
    {
      name: 'Sarah Jenkins',
      email: 'manager@transitops.com',
      password: global.useLocalMockDB ? hashedPassword : 'password123',
      role: 'Fleet Manager',
      rememberMe: true
    },
    {
      name: 'Alex Rivera',
      email: 'dispatcher@transitops.com',
      password: global.useLocalMockDB ? hashedPassword : 'password123',
      role: 'Dispatcher',
      rememberMe: true
    },
    {
      name: 'Captain Marcus Vance',
      email: 'safety@transitops.com',
      password: global.useLocalMockDB ? hashedPassword : 'password123',
      role: 'Safety Officer',
      rememberMe: true
    },
    {
      name: 'Elena Rostova',
      email: 'finance@transitops.com',
      password: global.useLocalMockDB ? hashedPassword : 'password123',
      role: 'Financial Analyst',
      rememberMe: true
    }
  ];

  const seededUsers = [];
  for (let u of users) {
    const user = await DataService.create('User', u);
    seededUsers.push(user);
  }

  console.log('Seeding vehicle registry...');

  const vehicles = [
    {
      registrationNumber: 'MH-12-PQ-1234',
      name: 'Tata Ace Gold Cargo Winger',
      model: 'Ace Gold 2024',
      type: 'Van',
      capacity: 1500,
      currentOdometer: 12450,
      acquisitionCost: 45000,
      purchaseDate: new Date('2024-02-15'),
      insuranceExpiry: new Date('2026-08-15'),
      fitnessExpiry: new Date('2026-09-01'),
      status: 'Available',
      imageUrl: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=400'
    },
    {
      registrationNumber: 'HR-26-CD-5678',
      name: 'Tata Prima Tipper Heavy Semi',
      model: 'Prima 5530.S 2023',
      type: 'Semi-Truck',
      capacity: 18000,
      currentOdometer: 94800,
      acquisitionCost: 145000,
      purchaseDate: new Date('2023-05-10'),
      insuranceExpiry: new Date('2026-05-10'), // Will trigger notification soon
      fitnessExpiry: new Date('2026-11-12'),
      status: 'On Trip',
      imageUrl: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=400'
    },
    {
      registrationNumber: 'DL-3C-AB-9012',
      name: 'Eicher Pro Box Truck',
      model: 'Pro 2049 2022',
      type: 'Box Truck',
      capacity: 4500,
      currentOdometer: 41200,
      acquisitionCost: 65000,
      purchaseDate: new Date('2022-08-20'),
      insuranceExpiry: new Date('2026-08-20'),
      fitnessExpiry: new Date('2026-07-28'), // Will trigger fitness expiry warning
      status: 'In Shop',
      imageUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=400'
    },
    {
      registrationNumber: 'KA-03-XY-3456',
      name: 'Ashok Leyland Flatbed Carrier',
      model: 'Taurus 2820 2023',
      type: 'Flatbed',
      capacity: 15000,
      currentOdometer: 72300,
      acquisitionCost: 130000,
      purchaseDate: new Date('2023-01-11'),
      insuranceExpiry: new Date('2026-12-15'),
      fitnessExpiry: new Date('2026-12-01'),
      status: 'Available',
      imageUrl: 'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&q=80&w=400'
    },
    {
      registrationNumber: 'GJ-01-ZA-7890',
      name: 'BharatBenz Refrigerated Truck',
      model: '2823R 2024',
      type: 'Refrigerated Truck',
      capacity: 12000,
      currentOdometer: 15400,
      acquisitionCost: 160000,
      purchaseDate: new Date('2024-03-01'),
      insuranceExpiry: new Date('2026-03-01'), // Expired (mock notice)
      fitnessExpiry: new Date('2026-09-01'),
      status: 'Retired',
      imageUrl: 'https://images.unsplash.com/photo-1516576880881-140175b02009?auto=format&fit=crop&q=80&w=400'
    }
  ];

  const seededVehicles = [];
  for (let v of vehicles) {
    const vehicle = await DataService.create('Vehicle', v);
    seededVehicles.push(vehicle);
  }

  console.log('Seeding driver registry...');

  const drivers = [
    {
      name: 'Rajesh Kumar',
      licenseNumber: 'DL-1420210043210',
      licenseCategory: 'HMV',
      licenseExpiry: new Date('2026-07-20'), // Expiring soon warning
      phone: '+91-9876543210',
      email: 'rajesh.k@transitops.in',
      address: '104, Saket Block E, New Delhi, Delhi 110017',
      emergencyContact: 'Sunita Devi (Spouse) - +91-9876543211',
      safetyScore: 96,
      experience: 12,
      photoUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200',
      status: 'On Trip'
    },
    {
      name: 'Amit Singh',
      licenseNumber: 'HR-2620150098765',
      licenseCategory: 'TRANS',
      licenseExpiry: new Date('2028-11-15'),
      phone: '+91-8765432109',
      email: 'amit.s@transitops.in',
      address: 'Sector 45, Near Huda Market, Gurugram, Haryana 122003',
      emergencyContact: 'Suresh Singh (Brother) - +91-8765432108',
      safetyScore: 98,
      experience: 8,
      photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
      status: 'Available'
    },
    {
      name: 'Vikram Patel',
      licenseNumber: 'GJ-0120180012345',
      licenseCategory: 'LMV-GV',
      licenseExpiry: new Date('2026-08-30'),
      phone: '+91-7654321098',
      email: 'vikram.p@transitops.in',
      address: '78 Satellite Road, Ahmedabad, Gujarat 380015',
      emergencyContact: 'Sarla Patel (Mother) - +91-7654321097',
      safetyScore: 89,
      experience: 5,
      photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
      status: 'Available'
    },
    {
      name: 'Arjun Sharma',
      licenseNumber: 'MH-1220120054321',
      licenseCategory: 'Trailer',
      licenseExpiry: new Date('2027-02-14'),
      phone: '+91-6543210987',
      email: 'arjun.s@transitops.in',
      address: '15 Kothrud, Pune, Maharashtra 411038',
      emergencyContact: 'Pooja Sharma (Spouse) - +91-6543210986',
      safetyScore: 92,
      experience: 15,
      photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200',
      status: 'Suspended'
    }
  ];

  const seededDrivers = [];
  for (let d of drivers) {
    const driver = await DataService.create('Driver', d);
    seededDrivers.push(driver);
  }

  console.log('Seeding trips...');

  const trips = [
    {
      source: 'Mumbai Port Terminal',
      destination: 'Pune Logistics Park',
      vehicle: seededVehicles[1]._id, // Tata Prima (On Trip)
      driver: seededDrivers[0]._id,  // Rajesh Kumar (On Trip)
      cargoWeight: 14200,
      distance: 385,
      expectedRevenue: 3200,
      tripDate: new Date(),
      status: 'Dispatched',
      timeline: [
        { status: 'Draft', timestamp: new Date(Date.now() - 3600000 * 4), updatedBy: 'Alex Rivera' },
        { status: 'Dispatched', timestamp: new Date(Date.now() - 3600000 * 3), updatedBy: 'Alex Rivera' }
      ]
    },
    {
      source: 'Delhi Distribution Center',
      destination: 'Gurugram Industrial Depot',
      vehicle: seededVehicles[0]._id, // Tata Ace Gold
      driver: seededDrivers[1]._id,  // Amit Singh
      cargoWeight: 800,
      distance: 130,
      expectedRevenue: 650,
      tripDate: new Date(Date.now() - 86400000), // Yesterday
      status: 'Completed',
      timeline: [
        { status: 'Draft', timestamp: new Date(Date.now() - 86400000 - 3600000 * 5), updatedBy: 'Alex Rivera' },
        { status: 'Dispatched', timestamp: new Date(Date.now() - 86400000 - 3600000 * 4), updatedBy: 'Alex Rivera' },
        { status: 'Completed', timestamp: new Date(Date.now() - 86400000 - 3600000 * 1), updatedBy: 'Alex Rivera' }
      ]
    },
    {
      source: 'Bengaluru Warehouse',
      destination: 'Chennai Port',
      vehicle: seededVehicles[3]._id, // Ashok Leyland Flatbed
      driver: seededDrivers[2]._id,  // Vikram Patel
      cargoWeight: 12500,
      distance: 960,
      expectedRevenue: 8500,
      tripDate: new Date(Date.now() + 86400000 * 2), // In 2 days
      status: 'Draft',
      timeline: [
        { status: 'Draft', timestamp: new Date(), updatedBy: 'Alex Rivera' }
      ]
    }
  ];

  for (let t of trips) {
    await DataService.create('Trip', t);
  }

  console.log('Seeding maintenance records...');

  const maintenances = [
    {
      vehicle: seededVehicles[2]._id, // Eicher Pro Box Truck (In Shop)
      serviceType: 'Engine Diagnostic',
      description: 'Check engine light indicator flashing. Exhaust manifold inspection and oxygen sensor replacement.',
      cost: 1450,
      serviceCenter: 'Narayana Truck Service Center',
      date: new Date(Date.now() - 86400000 * 2),
      status: 'Open'
    },
    {
      vehicle: seededVehicles[0]._id, // Tata Ace Gold
      serviceType: 'Routine Service',
      description: 'Lube, Oil, Filter (LOF) service and tire rotation.',
      cost: 250,
      serviceCenter: 'Tata Authorized Service Point #42',
      date: new Date(Date.now() - 86400000 * 20),
      status: 'Completed'
    }
  ];

  for (let m of maintenances) {
    await DataService.create('Maintenance', m);
  }

  console.log('Seeding fuel logs...');

  const fuelLogs = [
    {
      vehicle: seededVehicles[0]._id,
      fuelQuantity: 80,
      fuelCost: 120,
      date: new Date(Date.now() - 86400000 * 5),
      mileage: 12050
    },
    {
      vehicle: seededVehicles[1]._id,
      fuelQuantity: 450,
      fuelCost: 750,
      date: new Date(Date.now() - 86400000 * 3),
      mileage: 94100
    },
    {
      vehicle: seededVehicles[3]._id,
      fuelQuantity: 300,
      fuelCost: 480,
      date: new Date(Date.now() - 86400000 * 1),
      mileage: 72150
    }
  ];

  for (let f of fuelLogs) {
    await DataService.create('FuelLog', f);
  }

  console.log('Seeding expenses...');

  const expenses = [
    {
      vehicle: seededVehicles[1]._id,
      type: 'Toll',
      cost: 45,
      date: new Date(Date.now() - 86400000 * 2),
      description: 'NH-48 Mumbai-Pune Expressway Toll fee'
    },
    {
      vehicle: seededVehicles[2]._id,
      type: 'Insurance',
      cost: 2400,
      date: new Date(Date.now() - 86400000 * 45),
      description: 'Annual commercial vehicle physical damage insurance premium'
    },
    {
      vehicle: seededVehicles[0]._id,
      type: 'Repair',
      cost: 180,
      date: new Date(Date.now() - 86400000 * 12),
      description: 'Replaced cracked driver side rearview mirror'
    }
  ];

  for (let e of expenses) {
    await DataService.create('Expense', e);
  }

  console.log('Seeding notifications...');

  const notifications = [
    {
      type: 'License Expiry',
      title: 'Driver License Expiring Soon',
      message: 'Rajesh Kumar\'s license (DL-1420210043210) expires on 2026-07-20. Action required to renew.',
      read: false
    },
    {
      type: 'Maintenance Due',
      title: 'Scheduled Maintenance Alert',
      message: 'BharatBenz Refrigerated Truck requires a safety inspection check-up.',
      read: false
    },
    {
      type: 'Trip Completed',
      title: 'Trip Completed',
      message: 'Trip from Delhi Distribution Center to Gurugram Industrial Depot completed by Amit Singh.',
      read: true
    }
  ];

  for (let n of notifications) {
    await DataService.create('Notification', n);
  }

  console.log('Seeding audit logs...');

  const auditLogs = [
    {
      userId: seededUsers[0]._id,
      userName: 'Sarah Jenkins',
      action: 'LOGIN',
      details: 'Logged into the platform from IP: 192.168.1.42'
    },
    {
      userId: seededUsers[1]._id,
      userName: 'Alex Rivera',
      action: 'DISPATCH_TRIP',
      details: 'Dispatched trip from Mumbai Port Terminal to Pune Logistics Park with vehicle HR-26-CD-5678 and driver Rajesh Kumar'
    }
  ];

  for (let a of auditLogs) {
    await DataService.create('AuditLog', a);
  }

  console.log('============================================================');
  console.log('DATABASE SEEDED SUCCESSFULLY!');
  console.log(`- Created ${users.length} Users`);
  console.log(`- Created ${vehicles.length} Vehicles`);
  console.log(`- Created ${drivers.length} Drivers`);
  console.log(`- Created ${trips.length} Trips`);
  console.log(`- Created ${maintenances.length} Maintenance logs`);
  console.log(`- Created ${fuelLogs.length} Fuel logs`);
  console.log(`- Created ${expenses.length} Expenses`);
  console.log(`- Created ${notifications.length} Notifications`);
  console.log(`- Created ${auditLogs.length} Audit logs`);
  console.log('============================================================');
};

// Run seeder directly if run from CLI
if (require.main === module) {
  seedData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seeding process failed:', err);
      process.exit(1);
    });
}

module.exports = seedData;
