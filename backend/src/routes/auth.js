const express = require('express');
const bcrypt = require('bcryptjs');
const joi = require('joi');
const { v4: uuidv4 } = require('uuid');
const { User } = require('../models');
const { generateToken } = require('../utils/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Joi schemas
const registerSchema = joi.object({
  email: joi.string().email().required().trim().lowercase(),
  password: joi.string().min(8).required(),
  role: joi.string().valid('analyst', 'admin').default('analyst')
});

const loginSchema = joi.object({
  email: joi.string().email().required().trim().lowercase(),
  password: joi.string().required()
});

// --- Register Endpoint ---
router.post('/register', async (req, res, next) => {
  try {
    const { error, value } = registerSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: error.details[0].message,
          status: 400
        }
      });
    }

    const { email, password, role } = value;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        error: {
          message: 'Email is already registered',
          status: 409
        }
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Generate unique USR ID
    const userId = `USR-${uuidv4().split('-')[0].toUpperCase()}`;

    // Create user
    const newUser = await User.create({
      userId,
      email,
      passwordHash,
      role
    });

    logger.info(`User registered successfully: ${userId}`);

    // Generate token
    const token = generateToken(newUser);

    res.status(201).json({
      token,
      user: {
        userId: newUser.userId,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (err) {
    next(err);
  }
});

// --- Login Endpoint ---
router.post('/login', async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: error.details[0].message,
          status: 400
        }
      });
    }

    const { email, password } = value;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        error: {
          message: 'Invalid email or password',
          status: 401
        }
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        error: {
          message: 'Invalid email or password',
          status: 401
        }
      });
    }

    logger.info(`User logged in successfully: ${user.userId}`);

    // Generate token
    const token = generateToken(user);

    res.json({
      token,
      user: {
        userId: user.userId,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
