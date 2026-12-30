/* eslint-disable no-console */
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const connectDB = require('../config/db');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Counter = require('../models/Counter');
const { formatDateKey, calculateDaysInclusive } = require('./dateUtils');

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing demo collections...');
    await Promise.all([
      User.deleteMany({}),
      Attendance.deleteMany({}),
      Leave.deleteMany({}),
      Counter.deleteMany({}),
    ]);

    // Seed Counter starting at 5 so next registered employee gets EMP-0006
    await Counter.create({ _id: 'employeeId', seq: 5 });

    console.log('Creating Admin account and 5 sample employees...');

    // Admin account (DEV DEMO ONLY — change password before production!)
    const admin = await User.create({
      name: 'Priya Sharma',
      employeeId: 'ADM-0001',
      email: 'admin@hrms.com',
      phone: '+91 98765 00001',
      password: 'Admin@123',
      department: 'Human Resources',
      designation: 'HR Director',
      role: 'admin',
      status: 'Active',
      joiningDate: new Date('2023-01-10'),
      address: 'Connaught Place, New Delhi',
      leaveBalance: { casual: 12, sick: 10, paid: 20, emergency: 5, unpaid: 365 },
    });

    const sampleEmployeesData = [
      {
        name: 'Aarav Patel',
        employeeId: 'EMP-0001',
        email: 'aarav.patel@hrms.com',
        phone: '+91 98765 11101',
        password: 'Password@123',
        department: 'Engineering',
        designation: 'Senior Software Engineer',
        role: 'employee',
        status: 'Active',
        joiningDate: new Date('2023-06-15'),
        address: 'Koramangala, Bengaluru',
        leaveBalance: { casual: 10, sick: 8, paid: 14, emergency: 5, unpaid: 365 },
      },
      {
        name: 'Ananya Verma',
        employeeId: 'EMP-0002',
        email: 'ananya.verma@hrms.com',
        phone: '+91 98765 11102',
        password: 'Password@123',
        department: 'Design',
        designation: 'Lead UI/UX Designer',
        role: 'employee',
        status: 'Active',
        joiningDate: new Date('2024-01-20'),
        address: 'Bandra West, Mumbai',
        leaveBalance: { casual: 9, sick: 10, paid: 12, emergency: 4, unpaid: 365 },
      },
      {
        name: 'Rohan Mehta',
        employeeId: 'EMP-0003',
        email: 'rohan.mehta@hrms.com',
        phone: '+91 98765 11103',
        password: 'Password@123',
        department: 'Marketing',
        designation: 'Growth Marketing Manager',
        role: 'employee',
        status: 'Active',
        joiningDate: new Date('2024-03-01'),
        address: 'Cyber Hub, Gurugram',
        leaveBalance: { casual: 11, sick: 7, paid: 15, emergency: 5, unpaid: 365 },
      },
      {
        name: 'Sneha Reddy',
        employeeId: 'EMP-0004',
        email: 'sneha.reddy@hrms.com',
        phone: '+91 98765 11104',
        password: 'Password@123',
        department: 'Finance',
        designation: 'Financial Analyst',
        role: 'employee',
        status: 'Active',
        joiningDate: new Date('2024-07-12'),
        address: 'Hitech City, Hyderabad',
        leaveBalance: { casual: 12, sick: 9, paid: 13, emergency: 5, unpaid: 365 },
      },
      {
        name: 'Vikram Singh',
        employeeId: 'EMP-0005',
        email: 'vikram.singh@hrms.com',
        phone: '+91 98765 11105',
        password: 'Password@123',
        department: 'Sales',
        designation: 'Enterprise Account Executive',
        role: 'employee',
        status: 'Pending',
        joiningDate: new Date(),
        address: 'Indiranagar, Bengaluru',
        leaveBalance: { casual: 12, sick: 10, paid: 15, emergency: 5, unpaid: 365 },
      },
    ];

    const employees = [];
    for (const empData of sampleEmployeesData) {
      const emp = await User.create(empData);
      employees.push(emp);
    }

    console.log('Creating sample attendance records for the past 14 days...');
    const activeEmployees = employees.filter((e) => e.status === 'Active');
    const attendanceDocs = [];
    const now = new Date();

    for (let dayOffset = 14; dayOffset >= 0; dayOffset -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - dayOffset);
      const dow = d.getDay();
      if (dow === 0 || dow === 6) continue; // skip weekends

      const dateKey = formatDateKey(d);
      const isToday = dayOffset === 0;

      activeEmployees.forEach((emp, idx) => {
        // Keep one employee absent today for realistic dashboard stats
        if (isToday && idx === 3) return;
        // Occasional past absence
        if (!isToday && (dayOffset + idx) % 9 === 0) return;

        const isLate = (dayOffset + idx) % 5 === 0;
        const isHalfDay = !isToday && (dayOffset + idx) % 11 === 0;

        const checkIn = new Date(d);
        checkIn.setHours(isLate ? 10 : 9, isLate ? 12 + idx * 3 : 10 + idx * 4, 0, 0);

        let checkOut = null;
        let workingHours = 0;
        let status = isLate ? 'Late' : 'Present';

        if (!isToday || idx < 2) {
          checkOut = new Date(d);
          if (isHalfDay) {
            checkOut.setHours(checkIn.getHours() + 4, 0, 0, 0);
            workingHours = 4.0;
            status = 'Half Day';
          } else {
            checkOut.setHours(18, 15 + idx * 5, 0, 0);
            workingHours = Math.round(((checkOut - checkIn) / (1000 * 60 * 60)) * 100) / 100;
          }
        }

        attendanceDocs.push({
          employeeId: emp._id,
          date: dateKey,
          checkIn,
          checkOut,
          workingHours,
          status,
          isLate,
          location: {
            checkIn: {
              latitude: 12.9716 + idx * 0.01,
              longitude: 77.5946 + idx * 0.01,
              address: emp.address,
            },
            checkOut: checkOut
              ? {
                  latitude: 12.9716 + idx * 0.01,
                  longitude: 77.5946 + idx * 0.01,
                  address: emp.address,
                }
              : {},
          },
          notes: isLate ? 'Traffic delay' : '',
        });
      });
    }

    if (attendanceDocs.length > 0) {
      await Attendance.insertMany(attendanceDocs);
    }

    console.log('Creating sample leave requests...');
    const addDays = (base, offset) => {
      const dt = new Date(base);
      dt.setDate(dt.getDate() + offset);
      dt.setHours(0, 0, 0, 0);
      return dt;
    };

    const leaveSamples = [
      {
        employeeId: employees[0]._id,
        leaveType: 'Casual Leave',
        startDate: addDays(now, -10),
        endDate: addDays(now, -9),
        reason: 'Attending a family wedding out of town.',
        status: 'Approved',
        adminComment: 'Approved. Enjoy the celebration!',
        reviewedBy: admin._id,
        reviewedAt: addDays(now, -12),
        appliedAt: addDays(now, -13),
      },
      {
        employeeId: employees[1]._id,
        leaveType: 'Sick Leave',
        startDate: addDays(now, 3),
        endDate: addDays(now, 4),
        reason: 'Scheduled dental procedure and recovery rest.',
        status: 'Pending',
        adminComment: '',
        appliedAt: addDays(now, -1),
      },
      {
        employeeId: employees[2]._id,
        leaveType: 'Paid Leave',
        startDate: addDays(now, 7),
        endDate: addDays(now, 9),
        reason: 'Planned annual family vacation.',
        status: 'Pending',
        adminComment: '',
        appliedAt: now,
      },
      {
        employeeId: employees[3]._id,
        leaveType: 'Emergency Leave',
        startDate: addDays(now, -5),
        endDate: addDays(now, -5),
        reason: 'Urgent home plumbing repair.',
        status: 'Rejected',
        adminComment: 'Quarter-end close deadline; please reschedule if possible.',
        reviewedBy: admin._id,
        reviewedAt: addDays(now, -5),
        appliedAt: addDays(now, -6),
      },
      {
        employeeId: employees[0]._id,
        leaveType: 'Paid Leave',
        startDate: addDays(now, 14),
        endDate: addDays(now, 15),
        reason: 'Long weekend personal trip.',
        status: 'Pending',
        adminComment: '',
        appliedAt: now,
      },
    ];

    for (const l of leaveSamples) {
      await Leave.create({
        ...l,
        totalDays: calculateDaysInclusive(l.startDate, l.endDate),
      });
    }

    console.log('\n=========================================');
    console.log(' HRMS Seed Completed Successfully!');
    console.log('=========================================');
    console.log('⚠️  DEVELOPMENT DEMO CREDENTIALS ONLY — CHANGE BEFORE PRODUCTION\n');
    console.log(' Admin Account:');
    console.log('   Email:    admin@hrms.com');
    console.log('   Password: Admin@123\n');
    console.log(' Active Employees (Password: Password@123):');
    activeEmployees.forEach((e) => {
      console.log(`   - ${e.employeeId} | ${e.name} | ${e.email} (${e.department})`);
    });
    console.log('\n Pending Registration (for testing Admin approval):');
    console.log('   - EMP-0005 | Vikram Singh | vikram.singh@hrms.com (Sales)');
    console.log(`\n Attendance Records Created: ${attendanceDocs.length}`);
    console.log(` Leave Requests Created:     ${leaveSamples.length}`);
    console.log('=========================================\n');
  } catch (error) {
    console.error('Seed Error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
