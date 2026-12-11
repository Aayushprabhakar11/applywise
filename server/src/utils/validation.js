import { APPLICATION_STATUSES } from '../models/Application.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedApplicationFields = ['company', 'role', 'status', 'deadline', 'notes'];

export function validateCredentials(body, { registration = false } = {}) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      errors: ['Provide a valid credentials object.'],
      value: { name: '', email: '', password: '' },
    };
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (registration && (name.length < 2 || name.length > 60)) {
    errors.push('Name must be between 2 and 60 characters.');
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    errors.push('Enter a valid email address.');
  }
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    errors.push('Password must be at least 8 characters and no more than 72 bytes.');
  }

  return { errors, value: { name, email, password } };
}

export function validateApplication(body, { partial = false } = {}) {
  const errors = [];
  const value = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Provide an application object.'], value };
  }

  const unknownFields = Object.keys(body).filter((key) => !allowedApplicationFields.includes(key));
  if (unknownFields.length) errors.push(`Unexpected field: ${unknownFields[0]}.`);

  for (const field of ['company', 'role']) {
    if (!(field in body) && partial) continue;
    const content = typeof body[field] === 'string' ? body[field].trim() : '';
    if (!content || content.length > 100) {
      errors.push(`${field === 'company' ? 'Company' : 'Role'} is required and must be 100 characters or fewer.`);
    } else {
      value[field] = content;
    }
  }

  if ('status' in body) {
    if (!APPLICATION_STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${APPLICATION_STATUSES.join(', ')}.`);
    } else {
      value.status = body.status;
    }
  } else if (!partial) {
    value.status = 'Applied';
  }

  if ('deadline' in body) {
    if (body.deadline === '' || body.deadline === null) {
      value.deadline = null;
    } else if (
      typeof body.deadline !== 'string'
      || Number.isNaN(Date.parse(body.deadline))
      || (
        /^\d{4}-\d{2}-\d{2}$/.test(body.deadline)
        && new Date(body.deadline).toISOString().slice(0, 10) !== body.deadline
      )
    ) {
      errors.push('Deadline must be a valid date.');
    } else {
      value.deadline = new Date(body.deadline);
    }
  } else if (!partial) {
    value.deadline = null;
  }

  if ('notes' in body) {
    if (typeof body.notes !== 'string' || body.notes.length > 2000) {
      errors.push('Notes must be 2,000 characters or fewer.');
    } else {
      value.notes = body.notes.trim();
    }
  } else if (!partial) {
    value.notes = '';
  }

  return { errors, value };
}
