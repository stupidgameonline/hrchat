const USER_ID_REGEX = /^[A-Za-z0-9#_.@-]{3,40}$/;

export function stripHtml(input = '') {
  return String(input).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

export function sanitizeMessage(input = '') {
  return stripHtml(input).slice(0, 2000);
}

export function sanitizeUserId(input = '') {
  return stripHtml(input).slice(0, 40);
}

export function sanitizeName(input = '') {
  return stripHtml(input).slice(0, 80);
}

export function sanitizePassword(input = '') {
  return String(input).replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 100);
}

export function isValidUserId(userId) {
  return USER_ID_REGEX.test(userId);
}

export function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 8 && password.length <= 100;
}

export function isValidName(name) {
  return typeof name === 'string' && name.length >= 2 && name.length <= 80;
}
