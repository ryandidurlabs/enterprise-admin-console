# Enterprise Admin Console

A modern, web-based admin console for enterprise customers with comprehensive user management and SSO capabilities. Built with Node.js, Express, React, and MongoDB.

## Features

### 🔐 Authentication & Security
- User registration and login
- JWT-based authentication
- Role-based access control (Super Admin, Admin, User)
- Password policies and security
- Audit logging for all actions

### 👥 User Management
- Create, update, and delete users
- User role management
- User activation/deactivation
- Company-based user isolation
- User activity tracking

### 🏢 Company Management
- Multi-tenant architecture
- Company registration and setup
- Subscription management
- Company settings and preferences
- Usage statistics and analytics

### 🔑 Single Sign-On (SSO)
- SAML 2.0 support
- OAuth 2.0 integration
- LDAP authentication
- Configurable SSO providers
- SSO testing and validation

### 📊 Admin Dashboard
- Real-time statistics
- User activity monitoring
- Company overview
- Quick action buttons
- Responsive design

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Passport.js** - SSO integration
- **Helmet** - Security middleware

### Frontend
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Material-UI** - Component library
- **React Router** - Navigation
- **React Query** - Data fetching
- **React Hook Form** - Form handling

## Getting Started

### Prerequisites
- Node.js 18+ 
- MongoDB
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/enterprise-admin-console.git
   cd enterprise-admin-console
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd client && npm install
   cd ..
   ```

3. **Environment setup**
   ```bash
   cp env.example .env
   ```
   Edit `.env` with your configuration values.

4. **Start the development server**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 5000) and frontend development server (port 3000).

### Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Server Configuration
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/enterprise-admin

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=24h
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## Deployment

### Heroku Deployment

1. **Create a Heroku app**
   ```bash
   heroku create your-app-name
   ```

2. **Add MongoDB addon**
   ```bash
   heroku addons:create mongolab:sandbox
   ```

3. **Set environment variables**
   ```bash
   heroku config:set JWT_SECRET=your-secret-key
   heroku config:set JWT_REFRESH_SECRET=your-refresh-secret
   heroku config:set CLIENT_URL=https://your-app-name.herokuapp.com
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

### Docker Deployment

```bash
# Build the image
docker build -t enterprise-admin-console .

# Run the container
docker run -p 5000:5000 --env-file .env enterprise-admin-console
```

## API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Register new company and admin user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info
- `POST /api/auth/change-password` - Change user password

### User Management Endpoints

- `GET /api/users` - Get all users in company
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `PATCH /api/users/:id/toggle-status` - Toggle user active status

### Company Management Endpoints

- `GET /api/companies` - Get company details
- `PUT /api/companies` - Update company details
- `GET /api/companies/stats` - Get company statistics
- `PUT /api/companies/settings` - Update company settings

### SSO Configuration Endpoints

- `GET /api/sso/config` - Get SSO configuration
- `POST /api/sso/saml/configure` - Configure SAML SSO
- `POST /api/sso/oauth/configure` - Configure OAuth SSO
- `POST /api/sso/ldap/configure` - Configure LDAP SSO
- `POST /api/sso/test` - Test SSO connection
- `POST /api/sso/disable` - Disable SSO

## User Roles

### Super Admin
- Full system access
- Manage all companies
- System-wide statistics
- Audit log access

### Admin
- Manage company users
- Configure company settings
- Set up SSO
- View company statistics

### User
- Basic dashboard access
- Update own profile
- View company information

## Security Features

- **JWT Authentication** - Secure token-based authentication
- **Password Hashing** - bcrypt with salt rounds
- **Rate Limiting** - Prevent brute force attacks
- **CORS Protection** - Configured for production
- **Helmet Security** - Security headers
- **Input Validation** - Request validation and sanitization
- **Audit Logging** - Track all user actions

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, email support@yourcompany.com or create an issue in the repository.

## Roadmap

- [ ] Advanced reporting and analytics
- [ ] Email notifications and alerts
- [ ] API rate limiting per company
- [ ] Multi-language support
- [ ] Mobile app
- [ ] Advanced SSO providers (Azure AD, Google Workspace)
- [ ] Webhook integrations
- [ ] Advanced user permissions
- [ ] Company branding customization

