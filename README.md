# WorkPulse HRMS — Complete Full-Stack Mobile Application

A modern, enterprise-grade **Human Resource Management System (HRMS)** mobile application built with **React Native (Expo)** and a **Node.js + Express.js + MongoDB (Mongoose)** REST API backend.

Designed for both **Employees** and **HR Administrators**, featuring real JWT authentication, role-based access control, GPS location-based attendance tracking, leave balance workflows, real-time analytics, and a clean blue/indigo SaaS mobile interface.

---

## 📁 Project Structure

```
MOBILE-APP/
├── backend/                    # Node.js + Express + MongoDB REST API
│   ├── config/
│   │   └── db.js               # Mongoose connection setup
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── attendanceController.js
│   │   ├── authController.js
│   │   ├── employeeController.js
│   │   └── leaveController.js
│   ├── middleware/
│   │   ├── auth.js             # JWT protect & adminOnly role guard
│   │   ├── errorHandler.js     # Centralized error formatting
│   │   └── validate.js         # express-validator handler
│   ├── models/
│   │   ├── Attendance.js       # Unique {employeeId, date} index + GPS
│   │   ├── Counter.js          # Atomic EMP-XXXX auto-generator
│   │   ├── Leave.js            # Overlap-checked leave requests
│   │   └── User.js             # bcrypt hashed password + leaveBalance
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── attendanceRoutes.js
│   │   ├── authRoutes.js
│   │   ├── employeeRoutes.js
│   │   └── leaveRoutes.js
│   ├── utils/
│   │   ├── constants.js
│   │   ├── dateUtils.js
│   │   ├── generateEmployeeId.js
│   │   ├── generateToken.js
│   │   └── seed.js             # Development demo data seeder
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── mobile/                     # React Native (Expo) Mobile Application
│   ├── assets/                 # App icons, splash & favicon
│   ├── src/
│   │   ├── components/common/  # Reusable buttons, inputs, cards, modals, ProfileView
│   │   ├── constants/          # theme.js, config.js, options.js
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── hooks/              # useRefresh, useAsyncAction
│   │   ├── navigation/         # RootNavigator, AuthNavigator, EmployeeNavigator, AdminNavigator
│   │   ├── screens/
│   │   │   ├── auth/           # Splash, Login, Register, ForgotPassword
│   │   │   ├── employee/       # Dashboard, Attendance, Leave, Profile
│   │   │   └── admin/          # Dashboard, Employees, EmployeeDetail, Attendance, Leaves, Profile
│   │   ├── services/           # Axios client & API service modules
│   │   └── utils/              # formatters, validators, location, notifications
│   ├── App.js
│   ├── app.json
│   ├── babel.config.js
│   ├── index.js
│   └── package.json
└── README.md
```

---

## 🛠️ Tech Stack

### Mobile Frontend
- **React Native** + **Expo SDK 52**
- **React Navigation** (Native Stack + Bottom Tabs)
- **Axios** (interceptors for JWT bearer auth & 401 session handling)
- **AsyncStorage** (persistent auth sessions & configurable backend URL)
- **Expo Location** (GPS latitude/longitude + reverse geocoding on check-in/out)
- **Expo Notifications** (local attendance notifications)
- **Expo Linear Gradient** (enterprise UI accents)
- **Lucide React Native** icons

### Backend API
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose**
- **JWT (`jsonwebtoken`)** authentication
- **bcrypt.js** password hashing
- **express-validator** input validation
- **helmet**, **cors**, **morgan**, **dotenv**

---

## ✨ Key Features

### Authentication & Authorization
- Branded animated **Splash Screen**
- **Login** with email & password, JWT persistence via `AsyncStorage`
- **Employee Registration** with auto-generated `EMP-XXXX` ID (`Pending` status until Admin approval)
- **Forgot Password & Reset Password** (2-step 6-digit code flow)
- **Change Password** & **Logout** with confirmation modal
- **Role-based navigation** redirecting automatically to Employee or Admin experience
- **Dynamic Server Settings** modal on Login screen (with live `/api/health` connection tester!)

### Employee Experience (`Home`, `Attendance`, `Leave`, `Profile`)
- Real-time **Check In / Check Out** with GPS coordinate capture
- Duplicate check-in prevention & checkout-without-check-in guard
- Live working hours counter & automatic **Late Arrival** / **Half Day** detection
- Monthly summary stats (Present, Absent, Late, Working Hours, Leave Balance, Pending Leaves)
- Interactive **Monthly Attendance Calendar** with color-coded statuses & tap-for-details modal
- **Leave Management**: apply for Casual/Sick/Paid/Emergency/Unpaid leave, date validation, overlap prevention, balance checks, and status tracking
- Editable **Profile** (name, phone, address) + password update

### Admin Experience (`Dashboard`, `Employees`, `Attendance`, `Leaves`, `Profile`)
- Live KPI Dashboard: Total, Active, Pending Registrations, Present Today, Absent Today, Pending Leaves, Attendance Rate %
- **7-Day Attendance Trend** chart & **Department-wise** attendance progress bars
- **Employee Management**: search, filter by status/department, approve/reject pending signups, edit employee details, activate/deactivate, delete with confirmation (cascades attendance & leave cleanup)
- **Attendance Reports**: filter by date (or All Dates), department, and status with working hours totals
- **Leave Approvals**: filter by status, approve (automatically deducts employee leave balance), or reject with rejection reason

---

## ⚙️ Prerequisites

- **Node.js** v18+ (tested with v24)
- **npm** v9+
- **MongoDB** (either [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally OR a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- **Expo Go** app on Android/iOS (or Android Studio Emulator / Xcode Simulator)

---

## 🚀 Backend Setup

1. Open a terminal and navigate to `backend/`:
   ```bash
   cd backend
   npm install
   ```

2. Configure environment variables:
   - Copy `.env.example` to `.env` (already created for local dev):
     ```env
     PORT=5000
     NODE_ENV=development
     MONGO_URI=mongodb://127.0.0.1:27017/hrms_db
     JWT_SECRET=your_super_secret_jwt_key_change_in_production
     JWT_EXPIRES_IN=7d
     WORK_START_TIME=09:30
     LATE_GRACE_MINUTES=15
     HALF_DAY_HOURS=4.5
     CORS_ORIGIN=*
     ```
   - For **MongoDB Atlas**, replace `MONGO_URI` with your `mongodb+srv://...` connection string.

3. Seed demo data (Admin + 5 employees + 14 days of attendance + 5 leave requests):
   ```bash
   npm run seed
   ```

4. Start the backend server:
   ```bash
   npm run dev
   ```
   Verify health check at `http://localhost:5000/api/health`.

---

## 📱 Mobile App Setup

1. Open a second terminal and navigate to `mobile/`:
   ```bash
   cd mobile
   npm install
   ```

2. Start Expo:
   ```bash
   npx expo start
   ```

3. **Connecting to the Backend**:
   - **Android Emulator**: defaults automatically to `http://10.0.2.2:5000/api`
   - **iOS Simulator / Web**: defaults automatically to `http://localhost:5000/api`
   - **Physical Phone (Expo Go on same Wi-Fi)**:
     - Find your computer's local IP (`ipconfig` on Windows, `ifconfig` on macOS/Linux)
     - On the app's **Login Screen**, tap the **Server icon** (top-right corner)
     - Enter `http://<YOUR_PC_IP>:5000/api`, tap **Test**, then **Save**!

---

## 🔑 Development Demo Credentials

> ⚠️ **SECURITY WARNING:** These credentials are strictly for **local development and testing**. Delete seeded accounts and change `JWT_SECRET` and passwords before deploying to production.

| Role | Name | Email | Password | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Priya Sharma | `admin@hrms.com` | `Admin@123` | Active |
| **Employee** | Aarav Patel (`EMP-0001`) | `aarav.patel@hrms.com` | `Password@123` | Active |
| **Employee** | Ananya Verma (`EMP-0002`) | `ananya.verma@hrms.com` | `Password@123` | Active |
| **Employee** | Rohan Mehta (`EMP-0003`) | `rohan.mehta@hrms.com` | `Password@123` | Active |
| **Employee** | Sneha Reddy (`EMP-0004`) | `sneha.reddy@hrms.com` | `Password@123` | Active |
| **Employee** | Vikram Singh (`EMP-0005`) | `vikram.singh@hrms.com` | `Password@123` | **Pending** (for testing Admin Approval) |

---

## 📡 REST API Reference

All protected routes require header: `Authorization: Bearer <JWT_TOKEN>`

### Health
- `GET /api/health` — API status check

### Authentication
- `POST /api/auth/register` — Register new employee (`Pending` status, auto-generates `employeeId`)
- `POST /api/auth/login` — Login & receive JWT token
- `GET /api/auth/me` — Current user profile + today's attendance snapshot
- `PUT /api/auth/profile` — Update permitted profile fields (`name`, `phone`, `address`)
- `PATCH /api/auth/change-password` — Change password
- `POST /api/auth/forgot-password` — Generate 6-digit password reset code
- `POST /api/auth/reset-password` — Reset password with code

### Employees
- `GET /api/employees` *(Admin)* — List employees (`?search=&department=&status=`)
- `GET /api/employees/:id` *(Admin or Self)* — Employee details + summary
- `PUT /api/employees/:id` *(Admin or Self for permitted fields)* — Update employee
- `PATCH /api/employees/:id/status` *(Admin)* — Activate/Deactivate employee
- `PATCH /api/employees/:id/approve` *(Admin)* — Approve or reject pending registration
- `DELETE /api/employees/:id` *(Admin)* — Delete employee & cascade records

### Attendance
- `POST /api/attendance/check-in` — Clock in with optional GPS coords
- `POST /api/attendance/check-out` — Clock out & compute working hours
- `GET /api/attendance/my` — Monthly attendance records & calendar map (`?month=&year=`)
- `GET /api/attendance/all` *(Admin)* — Filter all records (`?date=&department=&status=&employeeId=`)
- `GET /api/attendance/summary` — Monthly metrics & recent activity

### Leaves
- `POST /api/leaves/apply` — Submit leave request (checks overlaps & balance)
- `GET /api/leaves/my` — Own leave history & balances
- `GET /api/leaves/all` *(Admin)* — All leave applications (`?status=&department=&leaveType=`)
- `PATCH /api/leaves/:id/approve` *(Admin)* — Approve leave & auto-deduct balance
- `PATCH /api/leaves/:id/reject` *(Admin)* — Reject leave with comment

### Admin Analytics
- `GET /api/admin/dashboard` *(Admin)* — Real-time KPIs & department stats
- `GET /api/admin/analytics` *(Admin)* — 7-day trend, monthly breakdown & leave distribution
