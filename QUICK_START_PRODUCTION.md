# ⚡ Quick Start - Deploy to Production in 30 Minutes

> **This file is part of PR #27 adding production-ready components**

## 🎯 What You Need

- Domain name (e.g., `seoplatform.com`)
- Hosting account (Render.com, DigitalOcean, or VPS)
- Stripe account (for payments)
- 15-30 minutes

## 🚀 Method 1: Render.com (Fastest - 15 min)

1. Create Render account with GitHub
2. Deploy PostgreSQL ($7/month)
3. Deploy Redis ($7/month) 
4. Deploy Backend service ($7/month)
5. Deploy Frontend static site ($7/month)
6. Configure custom domain
7. Seed demo data

**Total: ~$28/month**

## 🚀 Method 2: DigitalOcean App Platform (20 min)

1. Create DigitalOcean account
2. Create Managed PostgreSQL ($15/month)
3. Create Redis ($15/month)
4. Deploy with App Platform (auto-detect)
5. Configure environment variables
6. Setup database schema
7. Add custom domain

**Total: ~$54/month**

## 🚀 Method 3: Docker on VPS (30 min)

1. Create Ubuntu 22.04 VPS ($24/month)
2. Install Docker & Docker Compose
3. Clone repository
4. Configure environment files
5. Start with `docker-compose up -d`
6. Setup Nginx & SSL with certbot
7. Configure DNS

**Total: ~$24/month**

## ✅ Post-Deployment Checklist

- [ ] Test backend health endpoint
- [ ] Test frontend loads
- [ ] Create test user account
- [ ] Verify authentication works
- [ ] Test keyword tracking
- [ ] Test SEO audit features
- [ ] Verify email sending
- [ ] Test Stripe payments (test mode)

## 🔧 Common Issues

**Database connection errors:**
```bash
# Check DATABASE_URL is set correctly
echo $DATABASE_URL
```

**CORS errors:**
```bash
# Update CORS_ORIGINS in backend/.env
CORS_ORIGINS=https://yourdomain.com
```

**502 Bad Gateway:**
```bash
# Check backend logs
docker logs seo-platform-backend
```

## 📞 Support

See PRODUCTION_DEPLOYMENT_GUIDE.md for detailed troubleshooting.

**Ready to deploy! 🚀**
