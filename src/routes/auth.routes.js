const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const jsonStore = require('../storage/jsonStore');
const { signToken, authenticateToken } = require('../middleware/auth');
const { createHttpError } = require('../middleware/errorHandler');
const { requireFields, isValidEmail, sanitizeText, VALID_ROLES, VALID_ULBS } = require('../utils/validators');
const { recordAudit } = require('../utils/auditLogger');

const router = express.Router();

function publicUser(u) {
  const { passwordHash, ...safe } = u;
  return safe;
}

router.get('/demo-accounts', async (_req, res, next) => {
  try {
    const users = await jsonStore.readAll('users');
    res.json(users.filter((u) => u.isDemo).map(publicUser));
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['email', 'password']);
    if (missing.length) {
      throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);
    }

    const email = sanitizeText(req.body.email, 120).toLowerCase();
    const password = String(req.body.password);

    const users = await jsonStore.readAll('users');
    const user = users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw createHttpError(401, 'Invalid email or password.');
    }

    const token = signToken(user);
    await recordAudit({
      actor: user.name,
      role: user.role,
      action: 'USER_LOGIN',
      entity: 'users',
      entityId: user.id,
      ulb: user.ulb,
      details: `Authenticated session started (${user.email}).`
    });

    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const missing = requireFields(req.body, ['name', 'email', 'password']);
    if (missing.length) {
      throw createHttpError(400, `Missing required fields: ${missing.join(', ')}`);
    }

    const email = sanitizeText(req.body.email, 120).toLowerCase();
    if (!isValidEmail(email)) {
      throw createHttpError(400, 'Please enter a valid email address.');
    }

    const password = String(req.body.password);
    if (password.length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters.');
    }

    const role = VALID_ROLES.includes(req.body.role) ? req.body.role : 'citizen';
    const ulb = VALID_ULBS.includes(req.body.ulb) ? req.body.ulb : 'Bhubaneswar';

    const users = await jsonStore.readAll('users');
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw createHttpError(409, 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await jsonStore.insert('users', {
      id: uuidv4(),
      name: sanitizeText(req.body.name, 100),
      email,
      passwordHash,
      role,
      ulb,
      phone: sanitizeText(req.body.phone, 20),
      badgeId: sanitizeText(req.body.badgeId, 40) || `OD-${role.toUpperCase().slice(0, 3)}-${Math.floor(100 + Math.random() * 899)}`,
      isDemo: false,
      createdAt: new Date().toISOString()
    });

    const token = signToken(newUser);
    await recordAudit({
      actor: newUser.name,
      role: newUser.role,
      action: 'USER_REGISTER',
      entity: 'users',
      entityId: newUser.id,
      ulb: newUser.ulb,
      details: `New ${newUser.role} registered for ${newUser.ulb}.`
    });

    res.status(201).json({ token, user: publicUser(newUser) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    const user = await jsonStore.findById('users', req.user.sub);
    if (!user) {
      throw createHttpError(404, 'User record not found.');
    }
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
