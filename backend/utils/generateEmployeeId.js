const Counter = require('../models/Counter');

const generateEmployeeId = async () => {
  const counter = await Counter.findByIdAndUpdate(
    'employeeId',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(counter.seq).padStart(4, '0');
  return `EMP-${padded}`;
};

module.exports = generateEmployeeId;
