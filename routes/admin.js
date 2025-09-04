const express = require('express');
const { body, validationResult } = require('express-validator');
const Company = require('../models/Company');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticateToken, requireSuperAdmin } = require('../middleware/auth');

const router = express.Router();

// Get all companies (super admin only)
router.get('/companies', [authenticateToken, requireSuperAdmin], async (req, res) => {
  try {
    const { page = 1, limit = 10, search, isActive } = req.query;
    const query = {};

    // Add search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { domain: { $regex: search, $options: 'i' } }
      ];
    }

    // Add active status filter
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const companies = await Company.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Company.countDocuments(query);

    res.json({
      companies,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({ message: 'Failed to get companies' });
  }
});

// Get company by ID (super admin only)
router.get('/companies/:id', [authenticateToken, requireSuperAdmin], async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // Get user count for this company
    const userCount = await User.countDocuments({ company: company._id });

    res.json({ company, userCount });
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({ message: 'Failed to get company' });
  }
});

// Update company subscription (super admin only)
router.put('/companies/:id/subscription', [
  authenticateToken,
  requireSuperAdmin,
  body('plan').isIn(['free', 'basic', 'premium', 'enterprise']),
  body('maxUsers').isInt({ min: 1 }),
  body('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    const { plan, maxUsers, endDate } = req.body;

    company.subscription.plan = plan;
    company.subscription.maxUsers = maxUsers;
    if (endDate) {
      company.subscription.endDate = new Date(endDate);
    }

    await company.save();

    res.json({
      message: 'Company subscription updated successfully',
      subscription: company.subscription
    });
  } catch (error) {
    console.error('Update subscription error:', error);
    res.status(500).json({ message: 'Failed to update subscription' });
  }
});

// Toggle company active status (super admin only)
router.patch('/companies/:id/toggle-status', [authenticateToken, requireSuperAdmin], async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    company.isActive = !company.isActive;
    await company.save();

    res.json({
      message: `Company ${company.isActive ? 'activated' : 'deactivated'} successfully`,
      company
    });
  } catch (error) {
    console.error('Toggle company status error:', error);
    res.status(500).json({ message: 'Failed to toggle company status' });
  }
});

// Get system statistics (super admin only)
router.get('/stats', [authenticateToken, requireSuperAdmin], async (req, res) => {
  try {
    // Get total companies
    const totalCompanies = await Company.countDocuments();
    const activeCompanies = await Company.countDocuments({ isActive: true });

    // Get total users
    const totalUsers = await User.countDocuments();
    const activeUsers = await Company.countDocuments({ isActive: true });

    // Get users by role
    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get companies by subscription plan
    const companiesByPlan = await Company.aggregate([
      {
        $group: {
          _id: '$subscription.plan',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent registrations
    const recentRegistrations = await Company.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('name domain createdAt subscription.plan');

    // Get recent activity
    const recentActivity = await AuditLog.find()
      .populate('user', 'firstName lastName email')
      .populate('company', 'name domain')
      .sort({ timestamp: -1 })
      .limit(20);

    res.json({
      companies: {
        total: totalCompanies,
        active: activeCompanies
      },
      users: {
        total: totalUsers,
        active: activeUsers,
        byRole: usersByRole
      },
      subscriptions: {
        byPlan: companiesByPlan
      },
      recentRegistrations,
      recentActivity
    });
  } catch (error) {
    console.error('Get system stats error:', error);
    res.status(500).json({ message: 'Failed to get system statistics' });
  }
});

// Get audit logs (super admin only)
router.get('/audit-logs', [authenticateToken, requireSuperAdmin], async (req, res) => {
  try {
    const { page = 1, limit = 50, companyId, userId, action, startDate, endDate } = req.query;
    const query = {};

    if (companyId) query.company = companyId;
    if (userId) query.user = userId;
    if (action) query.action = action;
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const logs = await AuditLog.find(query)
      .populate('user', 'firstName lastName email')
      .populate('company', 'name domain')
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await AuditLog.countDocuments(query);

    res.json({
      logs,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ message: 'Failed to get audit logs' });
  }
});

module.exports = router;

