# Deployment Guide

This guide will help you deploy the Enterprise Admin Console to Heroku.

## Prerequisites

- Heroku CLI installed
- Git repository
- MongoDB Atlas account (recommended) or Heroku MongoDB addon

## Step 1: Prepare Your Application

1. **Clone and setup your repository**
   ```bash
   git clone <your-repo-url>
   cd enterprise-admin-console
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd client && npm install && cd ..
   ```

3. **Test locally**
   ```bash
   npm run dev
   ```

## Step 2: Heroku Setup

1. **Login to Heroku**
   ```bash
   heroku login
   ```

2. **Create a new Heroku app**
   ```bash
   heroku create your-app-name
   ```

3. **Add MongoDB addon**
   ```bash
   heroku addons:create mongolab:sandbox
   ```

## Step 3: Environment Configuration

1. **Set environment variables**
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set JWT_SECRET=$(openssl rand -base64 32)
   heroku config:set JWT_REFRESH_SECRET=$(openssl rand -base64 32)
   heroku config:set CLIENT_URL=https://your-app-name.herokuapp.com
   ```

2. **Optional: Set additional environment variables**
   ```bash
   heroku config:set EMAIL_HOST=smtp.gmail.com
   heroku config:set EMAIL_PORT=587
   heroku config:set EMAIL_USER=your-email@gmail.com
   heroku config:set EMAIL_PASS=your-app-password
   ```

## Step 4: Deploy

1. **Deploy to Heroku**
   ```bash
   git add .
   git commit -m "Initial deployment"
   git push heroku main
   ```

2. **Check deployment status**
   ```bash
   heroku logs --tail
   ```

3. **Open your app**
   ```bash
   heroku open
   ```

## Step 5: Post-Deployment Setup

1. **Create your first admin account**
   - Visit your app URL
   - Click "Sign up here" on the login page
   - Register with your company details

2. **Configure SSO (Optional)**
   - Login as admin
   - Navigate to SSO Configuration
   - Set up your SAML/OAuth/LDAP provider

## Environment Variables Reference

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NODE_ENV` | Environment | Yes | `production` |
| `PORT` | Server port | No | `5000` |
| `CLIENT_URL` | Frontend URL | Yes | - |
| `MONGODB_URI` | Database URL | Yes | Auto-set by addon |
| `JWT_SECRET` | JWT signing secret | Yes | - |
| `JWT_REFRESH_SECRET` | JWT refresh secret | Yes | - |
| `JWT_EXPIRES_IN` | Token expiration | No | `24h` |
| `EMAIL_HOST` | SMTP host | No | - |
| `EMAIL_PORT` | SMTP port | No | `587` |
| `EMAIL_USER` | SMTP username | No | - |
| `EMAIL_PASS` | SMTP password | No | - |

## Troubleshooting

### Common Issues

1. **Build fails**
   ```bash
   heroku logs --tail
   ```
   Check for missing dependencies or build errors.

2. **Database connection issues**
   ```bash
   heroku config:get MONGODB_URI
   ```
   Verify MongoDB URI is set correctly.

3. **Frontend not loading**
   - Check if `CLIENT_URL` is set correctly
   - Verify the build process completed successfully

### Useful Commands

```bash
# View logs
heroku logs --tail

# Check config
heroku config

# Restart app
heroku restart

# Scale dynos
heroku ps:scale web=1

# Open app
heroku open

# Access database
heroku run node -e "console.log(process.env.MONGODB_URI)"
```

## Scaling

### Horizontal Scaling
```bash
heroku ps:scale web=2
```

### Database Scaling
```bash
heroku addons:upgrade mongolab:shared-cluster-0
```

## Monitoring

1. **Enable Heroku metrics**
   ```bash
   heroku addons:create newrelic:wayne
   ```

2. **Set up logging**
   ```bash
   heroku addons:create papertrail:choklad
   ```

## Security Considerations

1. **Use strong JWT secrets**
2. **Enable HTTPS** (automatic on Heroku)
3. **Set up proper CORS** for production
4. **Use environment variables** for sensitive data
5. **Regular security updates**

## Backup Strategy

1. **Database backups**
   ```bash
   heroku addons:create mongolab:backup
   ```

2. **Application backups**
   - Use Git for code versioning
   - Store environment variables securely
   - Document configuration changes

## Custom Domain (Optional)

1. **Add custom domain**
   ```bash
   heroku domains:add www.yourdomain.com
   ```

2. **Configure DNS**
   - Point your domain to Heroku
   - Update `CLIENT_URL` environment variable

## SSL Certificate

Heroku provides SSL certificates automatically for `*.herokuapp.com` domains. For custom domains:

```bash
heroku certs:add server.crt server.key
```

## Performance Optimization

1. **Enable gzip compression**
2. **Use CDN for static assets**
3. **Optimize database queries**
4. **Implement caching strategies**

## Maintenance

1. **Regular updates**
   ```bash
   npm update
   git add package*.json
   git commit -m "Update dependencies"
   git push heroku main
   ```

2. **Monitor performance**
   - Use Heroku metrics
   - Set up alerts
   - Monitor error rates

## Support

For deployment issues:
1. Check Heroku logs
2. Review environment variables
3. Verify database connectivity
4. Test locally first

For application issues:
1. Check the application logs
2. Review the API documentation
3. Test individual endpoints

