import type { RegisterInput } from '@/api/auth';

import type { FormErrors } from './errors';

// Same rules as the backend, checked here first so mistakes show without a request.
// An empty result means the form can be sent.

type FieldErrors = FormErrors['fields'];

// Only catches obvious typos. The server has the final say.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkEmail(email: string) {
  const value = email.trim();
  if (!value) return 'Enter your email.';
  if (value.length > 254 || !EMAIL_PATTERN.test(value))
    return 'Please enter a valid email address.';
}

function checkName(name: string, label: string) {
  if (!name.trim()) return `Enter your ${label}.`;
  if (name.length > 100) return `Your ${label} can be up to 100 characters.`;
}

// \p{L} and \p{Nd} also match letters like ą or š, as the backend does.
function checkNewPassword(password: string) {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 256) return 'Use at most 256 characters.';
  if (!/\p{L}/u.test(password) || !/\p{Nd}/u.test(password)) {
    return 'Use at least one letter and one digit.';
  }
}

// Drops the fields that passed, so callers can just count what is left.
function onlyFailed(results: Record<string, string | undefined>): FieldErrors {
  return Object.fromEntries(Object.entries(results).filter(([, message]) => message));
}

// No password rules on login: it only has to match what was registered.
export function validateLogin(email: string, password: string) {
  return onlyFailed({
    email: checkEmail(email),
    password: password ? undefined : 'Enter your password.',
  });
}

export function validateRegister(input: RegisterInput) {
  return onlyFailed({
    firstName: checkName(input.firstName, 'first name'),
    lastName: checkName(input.lastName, 'last name'),
    email: checkEmail(input.email),
    password: checkNewPassword(input.password),
    confirmPassword:
      input.confirmPassword === input.password ? undefined : 'Passwords do not match.',
  });
}
