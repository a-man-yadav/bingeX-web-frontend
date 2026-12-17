export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { id: 'upper', label: '1 uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { id: 'lower', label: '1 lowercase letter', test: (v) => /[a-z]/.test(v) },
  { id: 'number', label: '1 number', test: (v) => /\d/.test(v) },
  { id: 'special', label: '1 special character', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
];

export const isPasswordValid = (password) =>
  typeof password === 'string' && PASSWORD_RULES.every((rule) => rule.test(password));
