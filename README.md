# 🚚 TransitOps - Smart Transport Operations Platform

TransitOps is a production-grade, highly-aesthetic SaaS platform for fleet management and transport operations. Designed for live hackathon evaluation, it features secure JWT role-based access control, automated expiry notifications, an interactive timeline logs dispatcher, and a resilient database fallback mechanism.

---

## ⚡ Quick Start

### 1. Pre-requisites & Database Seeding
Ensure you have **Node.js** installed. If you have MongoDB running locally, the platform will connect to it automatically. If not, the backend will transition to a localized JSON mock database (`backend/data/db_mock.json`).

Navigate to the backend folder and populate the database with seed data:
```bash
cd backend
npm run seed
```

Verify operations rules by running the backend verification suite:
```bash
node tests/verify.js
```

### 2. Boot the Platform
In the root directory, double-click the **`start.bat`** script (or run it from the console). This will concurrently launch:
- The Express.js API server on `http://localhost:5000`
- The React Vite client dashboard on `http://localhost:3000`

👉 **Open your browser and navigate to: [http://localhost:3000](http://localhost:3000)**

---

## 🔑 Demo Credentials

The login screen features click-to-fill role credential cards. You can log in using these preset profiles (the password is `password123` for all):

| Profile Role | Email Address | Description |
|---|---|---|
| **Fleet Manager** | `manager@transitops.com` | Sarah Jenkins (Full Administrative Ops Controls) |
| **Dispatcher** | `dispatcher@transitops.com` | Alex Rivera (Trip Timeline & Dispatch Controls) |
| **Safety Officer** | `safety@transitops.com` | Captain Marcus Vance (Driver Profiles, Ratings & Expiries) |
| **Financial Analyst** | `finance@transitops.com` | Elena Rostova (Fuel Registers & Expense Ledgers) |

*You can also click **"Sign Up"** at the bottom of the card to register a new user with custom roles.*

---

## 🛡️ Enforced Business Rules

- **Cargo Weight Limit:** Trips cannot be scheduled with cargo weights that exceed the maximum payload capacity of the selected vehicle.
- **Mutex Allocations:** Drivers and vehicles currently dispatched on an active route (status `"On Trip"`) cannot be assigned to another trip.
- **Maintenance Blockers:** Vehicles currently checked in for repairs (status `"In Shop"`) or retired from service (status `"Retired"`) cannot be dispatched.
- **Safety Exclusions:** Suspended drivers or operators whose commercial driver's license has expired cannot be scheduled.
- **Maintenance Status Loop:** Booking a vehicle for service automatically sets its status to `"In Shop"`. Completing the log entry automatically releases the vehicle, resetting its status to `"Available"`.

---

## 🏗️ Technical Stack

### Frontend
- **Framework:** React 19 & Vite
- **State Management:** Redux Toolkit & Axios Interceptors
- **Styling & Components:** Tailwind CSS & Glassmorphism classes
- **Icons & Telemetry:** Lucide Icons & Recharts (Bar, Line, Area, Pie)
- **Animations:** Framer Motion (Page entrance fades and card glides)

### Backend
- **Server:** Node.js & Express.js (MVC Architecture)
- **Database:** MongoDB & Mongoose (with automated JSON DB fallback)
- **Auth:** JWT Authentication & bcryptjs hashing
- **Uploads:** Multer (Local file parsing for vehicle images & driver photos)
- **Communications:** Nodemailer (integrated with Ethereal SMTP warning previews in the console log)

---

## 📁 Repository Directory Layout

```text
/demo
├── start.bat                   # Concurrently launches client and API server
├── README.md                   # Setup guide and operations handbook
├── backend
│   ├── config/db.js            # DB connection + Fallback check
│   ├── controllers/            # REST API MVC Controllers
│   ├── models/                 # Mongoose schemas
│   ├── middleware/             # Auth JWT, RBAC guards, and Multer upload settings
│   ├── routes/                 # Express API routes mapping
│   ├── services/
│   │   ├── dataService.js      # Resilient unified DB CRUD service
│   │   └── emailService.js     # Nodemailer test account integrations
│   ├── utils/
│   │   ├── seeder.js           # Sample database seeder
│   │   └── scheduler.js        # Background compliance checks cron
│   ├── tests/verify.js         # Integration assertions test suite
│   ├── uploads/                # Static directory for uploaded covers
│   ├── .env                    # System ports, secrets, SMTP settings
│   └── server.js               # Express server entrypoint
└── frontend
    ├── index.html              # HTML entry point (pre-loads font & dark mode)
    ├── tailwind.config.js      # Tailwind configurations & colors
    ├── vite.config.js          # Vite config & proxy mapping
    └── src
        ├── main.jsx            # React root mount
        ├── App.jsx             # Router, AuthGuard, and RoleGuard structures
        ├── index.css           # Global custom scrollbars, animations, print rules
        ├── redux/              # Redux store & Auth state management
        ├── layouts/            # Dashboard sidebar structure
        ├── services/api.js     # Axios client configuration with JWT intercepts
        └── pages/              # Views (Dashboard, Fleet, Drivers, Trips, etc.)
```
