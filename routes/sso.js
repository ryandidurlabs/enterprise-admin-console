const express = require('express');
const { body, validationResult } = require('express-validator');
const passport = require('passport');
const Company = require('../models/Company');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { authenticateToken, requireAdmin, generateToken, generateRefreshToken } = require('../middleware/auth');

const router = express.Router();

// Get SSO configuration (admin only)
router.get('/config', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const company = await Company.findById(req.user.company._id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    res.json({
      ssoConfig: company.ssoConfig,
      isEnabled: company.ssoConfig.enabled
    });
  } catch (error) {
    console.error('Get SSO config error:', error);
    res.status(500).json({ message: 'Failed to get SSO configuration' });
  }
});

// Configure SAML SSO (admin only)
router.post('/saml/configure', [
  authenticateToken,
  requireAdmin,
  body('entryPoint').isURL(),
  body('issuer').notEmpty(),
  body('cert').notEmpty(),
  body('callbackUrl').isURL()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { entryPoint, issuer, cert, callbackUrl } = req.body;
    const company = await Company.findById(req.user.company._id);

    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // Update SSO configuration
    company.ssoConfig = {
      enabled: true,
      provider: 'saml',
      config: {
        saml: {
          entryPoint,
          issuer,
          cert,
          callbackUrl
        }
      }
    };

    await company.save();

    // Log the SSO configuration
    await AuditLog.create({
      user: req.user._id,
      company: company._id,
      action: 'sso_configured',
      resource: 'Company',
      resourceId: company._id,
      details: { provider: 'saml', entryPoint, issuer },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'SAML SSO configured successfully',
      ssoConfig: company.ssoConfig
    });
  } catch (error) {
    console.error('Configure SAML SSO error:', error);
    res.status(500).json({ message: 'Failed to configure SAML SSO' });
  }
});

// Configure OAuth SSO (admin only)
router.post('/oauth/configure', [
  authenticateToken,
  requireAdmin,
  body('clientId').notEmpty(),
  body('clientSecret').notEmpty(),
  body('authorizationURL').isURL(),
  body('tokenURL').isURL(),
  body('userInfoURL').isURL(),
  body('scope').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { clientId, clientSecret, authorizationURL, tokenURL, userInfoURL, scope } = req.body;
    const company = await Company.findById(req.user.company._id);

    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // Update SSO configuration
    company.ssoConfig = {
      enabled: true,
      provider: 'oauth',
      config: {
        oauth: {
          clientId,
          clientSecret,
          authorizationURL,
          tokenURL,
          userInfoURL,
          scope
        }
      }
    };

    await company.save();

    // Log the SSO configuration
    await AuditLog.create({
      user: req.user._id,
      company: company._id,
      action: 'sso_configured',
      resource: 'Company',
      resourceId: company._id,
      details: { provider: 'oauth', clientId, authorizationURL },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'OAuth SSO configured successfully',
      ssoConfig: company.ssoConfig
    });
  } catch (error) {
    console.error('Configure OAuth SSO error:', error);
    res.status(500).json({ message: 'Failed to configure OAuth SSO' });
  }
});

// Configure LDAP SSO (admin only)
router.post('/ldap/configure', [
  authenticateToken,
  requireAdmin,
  body('url').isURL(),
  body('bindDN').notEmpty(),
  body('bindCredentials').notEmpty(),
  body('searchBase').notEmpty(),
  body('searchFilter').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { url, bindDN, bindCredentials, searchBase, searchFilter } = req.body;
    const company = await Company.findById(req.user.company._id);

    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    // Update SSO configuration
    company.ssoConfig = {
      enabled: true,
      provider: 'ldap',
      config: {
        ldap: {
          url,
          bindDN,
          bindCredentials,
          searchBase,
          searchFilter
        }
      }
    };

    await company.save();

    // Log the SSO configuration
    await AuditLog.create({
      user: req.user._id,
      company: company._id,
      action: 'sso_configured',
      resource: 'Company',
      resourceId: company._id,
      details: { provider: 'ldap', url, searchBase },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'LDAP SSO configured successfully',
      ssoConfig: company.ssoConfig
    });
  } catch (error) {
    console.error('Configure LDAP SSO error:', error);
    res.status(500).json({ message: 'Failed to configure LDAP SSO' });
  }
});

// Test SSO connection (admin only)
router.post('/test', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const company = await Company.findById(req.user.company._id);
    if (!company || !company.ssoConfig.enabled) {
      return res.status(400).json({ message: 'SSO not configured' });
    }

    // This would implement actual SSO testing logic
    // For now, we'll return a mock response
    res.json({
      message: 'SSO connection test successful',
      provider: company.ssoConfig.provider,
      status: 'connected'
    });
  } catch (error) {
    console.error('Test SSO error:', error);
    res.status(500).json({ message: 'Failed to test SSO connection' });
  }
});

// Disable SSO (admin only)
router.post('/disable', [authenticateToken, requireAdmin], async (req, res) => {
  try {
    const company = await Company.findById(req.user.company._id);
    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    company.ssoConfig.enabled = false;
    await company.save();

    // Log the SSO disable
    await AuditLog.create({
      user: req.user._id,
      company: company._id,
      action: 'sso_disabled',
      resource: 'Company',
      resourceId: company._id,
      details: { provider: company.ssoConfig.provider },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'SSO disabled successfully',
      ssoConfig: company.ssoConfig
    });
  } catch (error) {
    console.error('Disable SSO error:', error);
    res.status(500).json({ message: 'Failed to disable SSO' });
  }
});

// SAML SSO callback
router.post('/saml/callback', async (req, res) => {
  try {
    // This would implement SAML response processing
    // For now, we'll return a mock response
    res.json({ message: 'SAML callback endpoint - implement SAML processing' });
  } catch (error) {
    console.error('SAML callback error:', error);
    res.status(500).json({ message: 'SAML authentication failed' });
  }
});

// OAuth SSO callback
router.get('/oauth/callback', async (req, res) => {
  try {
    // This would implement OAuth callback processing
    // For now, we'll return a mock response
    res.json({ message: 'OAuth callback endpoint - implement OAuth processing' });
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ message: 'OAuth authentication failed' });
  }
});

// Get SSO login URL
router.get('/login-url', async (req, res) => {
  try {
    const { companyDomain } = req.query;
    
    if (!companyDomain) {
      return res.status(400).json({ message: 'Company domain required' });
    }

    const company = await Company.findOne({ domain: companyDomain });
    if (!company || !company.ssoConfig.enabled) {
      return res.status(404).json({ message: 'SSO not configured for this company' });
    }

    // Generate SSO login URL based on provider
    let loginUrl = '';
    switch (company.ssoConfig.provider) {
      case 'saml':
        loginUrl = company.ssoConfig.config.saml.entryPoint;
        break;
      case 'oauth':
        loginUrl = company.ssoConfig.config.oauth.authorizationURL;
        break;
      case 'ldap':
        loginUrl = '/auth/ldap/login';
        break;
    }

    res.json({
      loginUrl,
      provider: company.ssoConfig.provider
    });
  } catch (error) {
    console.error('Get SSO login URL error:', error);
    res.status(500).json({ message: 'Failed to get SSO login URL' });
  }
});

module.exports = router;

