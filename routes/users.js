const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Company = require('../models/Company');
const AuditLog = require('../models/AuditLog');
const { authenticateToken, requireAdmin, requireSameCompany } = require('../middleware/auth');

const router = express.Router();

// Get all users in company (admin only)
router.get('/', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role, isActive } = req.query;
    const query = { company: req.user.company._id };

    // Add search filter
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Add role filter
    if (role) {
      query.role = role;
    }

    // Add active status filter
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Failed to get users' });
  }
});

// Get user by ID
router.get('/:id', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      company: req.user.company._id
    }).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Failed to get user' });
  }
});

// Create new user (admin only)
router.post('/', [
  authenticateToken,
  requireAdmin,
  body('email').isEmail().normalizeEmail(),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 }),
  body('role').isIn(['admin', 'user']),
  body('password').optional().isLength({ min: 8 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, firstName, lastName, role, password, isSSOUser, ssoProvider, ssoId } = req.body;

    // Check if company can add more users
    const company = await Company.findById(req.user.company._id);
    if (!company.canAddUser()) {
      return res.status(400).json({ message: 'Company user limit reached' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create user
    const userData = {
      email,
      firstName,
      lastName,
      role,
      company: req.user.company._id,
      isSSOUser: isSSOUser || false
    };

    if (isSSOUser) {
      userData.ssoProvider = ssoProvider;
      userData.ssoId = ssoId;
    } else {
      userData.password = password;
    }

    const user = new User(userData);
    await user.save();

    // Log the user creation
    await AuditLog.create({
      user: req.user._id,
      company: req.user.company._id,
      action: 'user_created',
      resource: 'User',
      resourceId: user._id,
      details: { email, role, isSSOUser },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      message: 'User created successfully',
      user: await User.findById(user._id).select('-password')
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Failed to create user' });
  }
});

// Update user (admin only)
router.put('/:id', [
  authenticateToken,
  requireAdmin,
  body('firstName').optional().trim().isLength({ min: 1 }),
  body('lastName').optional().trim().isLength({ min: 1 }),
  body('role').optional().isIn(['admin', 'user']),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findOne({
      _id: req.params.id,
      company: req.user.company._id
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from demoting themselves
    if (user._id.toString() === req.user._id.toString() && req.body.role === 'user') {
      return res.status(400).json({ message: 'Cannot demote yourself' });
    }

    const { firstName, lastName, role, isActive } = req.body;

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (role) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();

    // Log the user update
    await AuditLog.create({
      user: req.user._id,
      company: req.user.company._id,
      action: 'user_updated',
      resource: 'User',
      resourceId: user._id,
      details: { firstName, lastName, role, isActive },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'User updated successfully',
      user: await User.findById(user._id).select('-password')
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Failed to update user' });
  }
});

// Delete user (admin only)
router.delete('/:id', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      company: req.user.company._id
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete yourself' });
    }

    await User.findByIdAndDelete(user._id);

    // Log the user deletion
    await AuditLog.create({
      user: req.user._id,
      company: req.user.company._id,
      action: 'user_deleted',
      resource: 'User',
      resourceId: user._id,
      details: { email: user.email },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

// Toggle user active status
router.patch('/:id/toggle-status', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      company: req.user.company._id
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot deactivate yourself' });
    }

    user.isActive = !user.isActive;
    await user.save();

    // Log the status change
    await AuditLog.create({
      user: req.user._id,
      company: req.user.company._id,
      action: user.isActive ? 'user_activated' : 'user_deactivated',
      resource: 'User',
      resourceId: user._id,
      details: { isActive: user.isActive },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user: await User.findById(user._id).select('-password')
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ message: 'Failed to toggle user status' });
  }
});

// Reset user password (admin only)
router.post('/:id/reset-password', [
  authenticateToken,
  requireAdmin,
  body('newPassword').isLength({ min: 8 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findOne({
      _id: req.params.id,
      company: req.user.company._id
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isSSOUser) {
      return res.status(400).json({ message: 'Cannot reset password for SSO user' });
    }

    user.password = req.body.newPassword;
    await user.save();

    // Log the password reset
    await AuditLog.create({
      user: req.user._id,
      company: req.user.company._id,
      action: 'password_changed',
      resource: 'User',
      resourceId: user._id,
      details: { resetBy: 'admin' },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

module.exports = router;

