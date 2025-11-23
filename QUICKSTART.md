# ⚡ Quick Start Guide - SEO Intelligence Platform

Get up and running in **1 minute**! 🚀

## 🎯 The Fastest Way

```bash
# 1. Clone
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform

# 2. Setup
make setup

# 3. Start!
make start
```

**Done!** 🎉

Open http://localhost:3000 in your browser.

---

## 📋 What Just Happened?

When you ran `make start`, Docker Compose started:

| Service | Port | URL |
|---------|------|-----|
| **Frontend** | 3000 | http://localhost:3000 |
| **Backend** | 4000 | http://localhost:4000 |
| **PostgreSQL** | 5432 | localhost:5432 |
| **Redis** | 6379 | localhost:6379 |
| **Neo4j** | 7474, 7687 | http://localhost:7474 |
| **BACOWR** | 8001 | http://localhost:8001/docs |
| **SEI-X** | 8000 | http://localhost:8000/docs |
| **QC Validator** | 8002 | http://localhost:8002/docs |
| **Link Planner** | 8003 | http://localhost:8003/docs |

---

## 🔧 Useful Commands

```bash
# Check if everything is running
make health

# View logs
make logs

# Stop everything
make stop

# Restart everything
make restart

# View all commands
make help
```

---

## 🎨 Try the Demo

Want to see what the platform looks like before setting up?

```bash
make demo
```

This opens 10 interactive HTML demos showcasing all features!

---

## 📊 What's Working?

- ✅ **Core SEO Features** (100% production-ready)
  - Keywords, Rankings, Backlinks
  - Competitors, Reports, Analytics

- ⚡ **AI Features** (mock implementations)
  - BACOWR - AI content generation
  - SEI-X - 11-language semantic analysis
  - QC Validator - Quality control
  - Link Planner - Strategic link building

---

## 🔑 Default Credentials

```
Email: test@example.com
Password: password123
```

(Change in production!)

---

## 📚 Next Steps

1. **Read the docs**: `docs/`
2. **Check system inventory**: `docs/SYSTEM_INVENTORY.md`
3. **Run tests**: `make test`
4. **Configure for production**: Edit `.env`

---

## 🆘 Troubleshooting

### Services won't start?

```bash
# Check Docker
docker --version
docker-compose --version

# Clean up and retry
make clean
make start
```

### Database errors?

```bash
# Reset database
make db-reset
```

### Port conflicts?

Edit `docker-compose.yml` and change port mappings.

---

## 💡 Pro Tips

**Fastest Development**:
```bash
# Start only what you need
docker-compose up postgres redis -d
cd backend && npm run start:dev
cd frontend && npm run dev
```

**Check Service Health**:
```bash
# Beautiful color-coded status
make health
```

**View Specific Logs**:
```bash
make logs-backend    # Backend only
make logs-services   # Microservices only
```

---

## 🎯 Platform Status

**Production Readiness**: 65%

| Component | Status |
|-----------|--------|
| Core Features | ✅ 100% |
| BACOWR | ⚠️ 20% (mock) |
| SEI-X | ⚠️ 15% (mock) |
| QC Validator | ⚠️ 30% (mock) |
| Link Planner | ⚠️ 25% (mock) |
| CSV Import | ⚠️ 60% (skal) |
| Testing | ⚠️ 10% (templates) |

**Ready for**: MVP deployment with mock features
**Time to 100%**: 3-4 weeks

---

## 🚀 Deploy to Production

```bash
# Configure production environment
cp .env.example .env.production
nano .env.production

# Build and deploy
make deploy
```

(Requires production environment setup)

---

## 📖 Full Documentation

- **System Inventory**: `docs/SYSTEM_INVENTORY.md`
- **Testing Guide**: `docs/TESTING_GUIDE.md`
- **Implementation Plans**: `docs/implementation-plans/`
- **README**: `README.md`

---

## 🎉 You're Ready!

The platform is running at http://localhost:3000

**Happy coding!** 🚀
