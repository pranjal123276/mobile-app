export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email).trim());

export const isValidPhone = (phone) => {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) errors.email = 'Email address is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
};

export const validateRegisterForm = ({
  name,
  email,
  phone,
  department,
  designation,
  password,
  confirmPassword,
}) => {
  const errors = {};
  if (!name.trim() || name.trim().length < 2) errors.name = 'Full name is required (min 2 chars)';
  if (!email.trim()) errors.email = 'Email address is required';
  else if (!isValidEmail(email)) errors.email = 'Enter a valid email address';
  if (!phone.trim()) errors.phone = 'Phone number is required';
  else if (!isValidPhone(phone)) errors.phone = 'Enter a valid phone number';
  if (!department) errors.department = 'Select a department';
  if (!designation.trim()) errors.designation = 'Designation is required';
  if (!password || password.length < 6) errors.password = 'Password must be at least 6 characters';
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
};
