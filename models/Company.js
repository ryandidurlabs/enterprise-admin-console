const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  domain: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  logo: {
    type: String
  },
  website: {
    type: String,
    trim: true
  },
  industry: {
    type: String,
    trim: true
  },
  size: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
    default: '1-10'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free'
    },
    startDate: {
      type: Date,
      default: Date.now
    },
    endDate: {
      type: Date
    },
    maxUsers: {
      type: Number,
      default: 5
    }
  },
  ssoConfig: {
    enabled: {
      type: Boolean,
      default: false
    },
    provider: {
      type: String,
      enum: ['saml', 'oauth', 'ldap']
    },
    config: {
      // SAML Configuration
      saml: {
        entryPoint: String,
        issuer: String,
        cert: String,
        callbackUrl: String
      },
      // OAuth Configuration
      oauth: {
        clientId: String,
        clientSecret: String,
        authorizationURL: String,
        tokenURL: String,
        userInfoURL: String,
        scope: String
      },
      // LDAP Configuration
      ldap: {
        url: String,
        bindDN: String,
        bindCredentials: String,
        searchBase: String,
        searchFilter: String
      }
    }
  },
  settings: {
    allowSelfRegistration: {
      type: Boolean,
      default: true
    },
    requireEmailVerification: {
      type: Boolean,
      default: true
    },
    passwordPolicy: {
      minLength: {
        type: Number,
        default: 8
      },
      requireUppercase: {
        type: Boolean,
        default: true
      },
      requireLowercase: {
        type: Boolean,
        default: true
      },
      requireNumbers: {
        type: Boolean,
        default: true
      },
      requireSpecialChars: {
        type: Boolean,
        default: true
      }
    }
  },
  contact: {
    email: {
      type: String,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  }
}, {
  timestamps: true
});

// Index for efficient queries
companySchema.index({ domain: 1 });
companySchema.index({ name: 1 });

// Virtual for user count
companySchema.virtual('userCount', {
  ref: 'User',
  localField: '_id',
  foreignField: 'company',
  count: true
});

// Check if company can add more users
companySchema.methods.canAddUser = function() {
  return this.userCount < this.subscription.maxUsers;
};

// Get subscription status
companySchema.methods.getSubscriptionStatus = function() {
  if (!this.subscription.endDate) return 'active';
  return this.subscription.endDate > new Date() ? 'active' : 'expired';
};

module.exports = mongoose.model('Company', companySchema);

