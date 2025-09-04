const express = require('express');
const { body, validationResult } = require('express-validator');
const Company = require('../models/Company');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get company details
router.get('/', authenticateToken, async (req, res) => {
  try {
    const company = await Company.findById(req.user.company._id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    res.json({ company });
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({ message: 'Failed to get company details' });
  }
});

// Update company details (admin only)
router.put('/', [
  authenticateToken,
  requireAdmin,
  body('name').optional().trim().isLength({ min: 1 }),
  body('description').optional().trim(),
  body('website').optional().isURL(),
  body('industry').optional().trim(),
  body('size').optional().isIn(['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const company = await Company.findById(req.user.company._id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    const { name, description, website, industry, size, contact } = req.body;

    if (name) company.name = name;
    if (description !== undefined) company.description = description;
    if (website) company.website = website;
    if (industry) company.industry = industry;
    if (size) company.size = size;
    if (contact) {
      company.contact = { ...company.contact, ...contact };
    }

    await company.save();

    // Log the company update
    await AuditLog.create({
      user: req.user._id,
      company: company._id,
      action: 'company_updated',
      resource: 'Company',
      resourceId: company._id,
      details: { name, description, website, industry, size },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'Company updated successfully',
      company
    });
  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({ message: 'Failed to update company' });
  }
});

// Get company statistics (admin only)
router.get('/stats', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const companyId = req.user.company._id;

    // Get user count by role
    const userStats = await User.aggregate([
      { $match: { company: companyId } },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get active vs inactive users
    const activeStats = await User.aggregate([
      { $match: { company: companyId } },
      {
        $group: {
          _id: '$isActive',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent activity
    const recentActivity = await AuditLog.find({ company: companyId })
      .populate('user', 'firstName lastName email')
      .sort({ timestamp: -1 })
      .limit(10);

    // Get SSO vs regular users
    const ssoStats = await User.aggregate([
      { $match: { company: companyId } },
      {
        $group: {
          _id: '$isSSOUser',
          count: { $sum: 1 }
        }
      }
    ]);

    const company = await Company.findById(companyId);

    res.json({
      userStats,
      activeStats,
      ssoStats,
      recentActivity,
      subscription: {
        plan: company.subscription.plan,
        maxUsers: company.subscription.maxUsers,
        currentUsers: await User.countDocuments({ company: companyId }),
        status: company.getSubscriptionStatus()
      }
    });
  } catch (error) {
    console.error('Get company stats error:', error);
    res.status(500).json({ message: 'Failed to get company statistics' });
  }
});

// Update company settings (admin only)
router.put('/settings', [
  authenticateToken,
  requireAdmin,
  body('allowSelfRegistration').optional().isBoolean(),
  body('requireEmailVerification').optional().isBoolean(),
  body('passwordPolicy').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const company = await Company.findById(req.user.company._id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    const { allowSelfRegistration, requireEmailVerification, passwordPolicy } = req.body;

    if (allowSelfRegistration !== undefined) {
      company.settings.allowSelfRegistration = allowSelfRegistration;
    }
    if (requireEmailVerification !== undefined) {
      company.settings.requireEmailVerification = requireEmailVerification;
    }
    if (passwordPolicy) {
      company.settings.passwordPolicy = { ...company.settings.passwordPolicy, ...passwordPolicy };
    }

    await company.save();

    // Log the settings update
    await AuditLog.create({
      user: req.user._id,
      company: company._id,
      action: 'settings_updated',
      resource: 'Company',
      resourceId: company._id,
      details: { allowSelfRegistration, requireEmailVerification, passwordPolicy },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'Company settings updated successfully',
      settings: company.settings
    });
  } catch (error) {
    console.error('Update company settings error:', error);
    res.status(500).json({ message: 'Failed to update company settings' });
  }
});

// Upload company logo (admin only)
router.post('/logo', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    // This would integrate with a file upload service like AWS S3, Cloudinary, etc.
    // For now, we'll just return a placeholder
    res.json({ message: 'Logo upload endpoint - integrate with file storage service' });
  } catch (error) {
    console.error('Upload logo error:', error);
    res.status(500).json({ message: 'Failed to upload logo' });
  }
});

module.exports = router;

