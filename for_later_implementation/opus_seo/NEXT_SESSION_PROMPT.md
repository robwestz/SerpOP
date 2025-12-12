# 🚀 NEXT SESSION PROMPT
## Resume Integration Work - Schema Design Phase

**Use this prompt to start your next session seamlessly.**

---

## 📋 Quick Context Reload

Copy-paste this entire prompt to resume work:

---

### PROMPT START ⬇️

```
Hej! Jag fortsätter med SEO-plattforms-integrationsprojektet.

## Vad som hänt hittills:

Jag körde en discovery-session med 3 agenter parallellt som analyserade projektet:

**Agent 1 (Database Architect):** Analyserade alla databaser
- 6 huvud-DBs + 211 kund-DBs
- 18 tabeller dokumenterade
- 5,160 rader data
- Resultat: docs/integration_analysis/SCHEMA_ANALYSIS.md

**Agent 2 (Code Archaeologist):** Inventerade all Python-kod
- 81 filer, 13,604 rader kod
- 53 aktiva moduler, 17 legacy
- 96% kod-duplicering i adapters
- Resultat: docs/integration_analysis/CODE_INVENTORY.md

**Agent 3 (Data Quality Inspector):** Kvalitetsanalys
- Data quality score: 88/100 (GOOD)
- Bara 3 invalid URLs (0.8%)
- 0% duplicates
- Resultat: docs/integration_analysis/DATA_QUALITY_REPORT.md

## Nuvarande status:

**Phase 1 (Discovery): ✅ KLAR**
**Phase 2 (Schema Design): ⏳ NÄSTA STEG**

## Kritiska blockers (måste fixas):

1. customer_id type mismatch (INTEGER vs VARCHAR)
2. Ingen customers-tabell i seo-analyst-app
3. Kolumnnamn-konflikter (pub_page_url vs src_url etc.)
4. Unified schema finns inte än

## Vad jag vill göra NU:

**Starta Agent 4: Integration Designer**

Agent 4 ska:
1. Designa unified database schema baserat på Agent 1-3 findings
2. Lösa customer_id konflikten
3. Skapa kolumn-mappings
4. Skriva migration scripts (DuckDB kan läsa SQLite direkt!)
5. Bygga validerings-queries

## Instruktioner:

1. **Läs först:** INTEGRATION_STATUS.md för fullständig kontext
2. **Läs sen:** docs/integration_analysis/SCHEMA_ANALYSIS.md (viktigast!)
3. **Starta Agent 4** med samma approach som Agent 1-3
4. **Skapa filer:**
   - docs/integration_analysis/UNIFIED_SCHEMA.sql
   - docs/integration_analysis/SCHEMA_MAPPING.md
   - docs/integration_analysis/MIGRATION_PLAN.md
   - migration/migrate_central_db.sql (DuckDB script)
   - migration/validate_migration.sql

## Agent 4 Special Instructions:

**Mission:** Design the perfect unified schema combining best of both projects.

**Key decisions to make:**
- customer_id type: INTEGER or VARCHAR? (recommend INTEGER)
- Column names: Standardize (pub_page_url → source_url)
- Which DB as target: Use seo-analyst-app (DuckDB) as target
- Migration strategy: DuckDB's ATTACH DATABASE for SQLite

**Deliverables:**
1. Complete unified schema (SQL)
2. Column mapping matrix (Markdown)
3. Migration scripts (DuckDB SQL)
4. Validation queries (SQL)
5. Step-by-step migration plan (Markdown)

**Time estimate:** 20-30 minutes

## När Agent 4 är klar:

Sammanfatta findings och föreslå nästa steg (troligen migration testing).

**KÖR! Starta Agent 4 nu! 🚀**
```

### PROMPT END ⬆️

---

## 🎯 Expected Outcomes from Next Session

After Agent 4 completes, you should have:

1. **UNIFIED_SCHEMA.sql**
   - Complete database schema
   - All tables, columns, indexes
   - Foreign key constraints
   - Sample data structure

2. **SCHEMA_MAPPING.md**
   - Column-by-column mapping
   - Data type conversions
   - Transformation logic
   - Edge case handling

3. **MIGRATION_PLAN.md**
   - Step-by-step execution plan
   - Batch processing strategy
   - Rollback procedures
   - Validation checkpoints

4. **Migration Scripts**
   - migrate_central_db.sql
   - migrate_customer_dbs.sql
   - validate_migration.sql
   - rollback_migration.sql

5. **Updated Status**
   - Blockers resolved or clear path forward
   - Phase 2 progress updated
   - Risk register updated
   - Next steps identified

---

## 📚 Context Files to Reference

**Must Read:**
1. `INTEGRATION_STATUS.md` - Current status dashboard
2. `docs/integration_analysis/SCHEMA_ANALYSIS.md` - Database details
3. `SESSION_LOG_2025-11-07.md` - What happened last session

**Good to Read:**
4. `docs/integration_analysis/CODE_INVENTORY.md` - Code structure
5. `docs/integration_analysis/DATA_QUALITY_REPORT.md` - Data quality

**Reference:**
6. `SYSTEM_PROMPT_SENIOR_DEV.md` - Your persona and principles
7. `INTEGRATION_START_PROMPT.md` - Original master plan

---

## 🔧 Quick Commands for Verification

```bash
# Verify all analysis files exist
ls -lh docs/integration_analysis/

# Check database files
ls -lh Every_Client_BacklinkDbProject/data/output/*.db
ls -lh seo-analyst-app/seo_analyst.db

# Count customer databases
find Every_Client_BacklinkDbProject/data/output/customers -name "*.db" | wc -l

# Verify Python environment
source .venv/Scripts/activate
python --version
pip list | grep -E "(duckdb|sqlite|pandas)"
```

---

## ⚡ Fast Track Option

If you want to skip straight to action:

**Ultra-Quick Prompt:**
```
Fortsätt SEO-integration projekt.
Läs: INTEGRATION_STATUS.md
Sen: Starta Agent 4 (Integration Designer)
enligt NEXT_SESSION_PROMPT.md
Kör nu!
```

---

## 🎯 Success Criteria for Next Session

Session complete when:
- [ ] Agent 4 has run successfully
- [ ] UNIFIED_SCHEMA.sql created and reviewed
- [ ] SCHEMA_MAPPING.md complete
- [ ] Migration scripts written
- [ ] Validation strategy documented
- [ ] All 4 critical blockers resolved or have clear solution
- [ ] Phase 2 progress updated to >50%

---

## 📊 Expected Timeline

**Agent 4 Execution:** 20-30 minutes
**Review & Discussion:** 10-15 minutes
**Adjustments:** 10-20 minutes
**Documentation:** 10 minutes
**Total Session:** 50-90 minutes

---

## 💡 Tips for Success

1. **Trust Agent 4** - It has access to all 3 previous agent reports
2. **Review carefully** - Schema design is critical, mistakes are expensive
3. **Ask questions** - If anything is unclear in the unified schema
4. **Test migration** - After scripts are ready, test with 1-2 customers
5. **Document decisions** - Every schema choice should have a reason

---

## 🚨 Red Flags to Watch For

If Agent 4 suggests:
- ❌ Manually exporting/importing data → Use DuckDB ATTACH instead
- ❌ VARCHAR customer_id → Prefer INTEGER for performance
- ❌ Keeping both naming conventions → Pick one and standardize
- ❌ No validation queries → MUST have validation
- ❌ "We'll handle edge cases later" → Handle them now

---

## 🎪 Your Persona Reminder

You are a **senior fullstack developer with 20 years experience**.

**Your strengths:**
- Creative database design
- Multi-perspective analytics
- Pragmatic problem-solving
- Clear communication

**Your principles:**
- Data first, always
- Design for correlation and insights
- Pragmatic perfectionism ("works now, scalable later")
- Show, don't tell (visualizations everywhere)

**Your style:**
- Explain WHY, not just WHAT
- Give alternatives when multiple solutions exist
- Warn about trade-offs
- Use concrete examples
- Be pragmatic

---

## 📞 Need Help?

**If things don't make sense:**
1. Read SESSION_LOG_2025-11-07.md for full context
2. Check INTEGRATION_STATUS.md for current state
3. Review agent reports in docs/integration_analysis/

**If you want to change direction:**
- Totally fine! This is your project
- Just document the decision and reasoning
- Update INTEGRATION_STATUS.md with new plan

---

## 🎬 Ready to Go!

**Everything is set up for a smooth continuation.**

Files are organized ✅
Context is documented ✅
Agent 4 is ready to launch ✅
Success criteria are clear ✅

**Just copy the prompt above and let's continue building! 🚀**

---

**Prepared by:** Session 2025-11-07
**Next Session:** Schema Design & Unification
**Status:** Ready to launch 🎯

---

*"Great projects are marathons, not sprints. But with good handoffs, each sprint counts."*
*- Senior Dev Team* 🏃‍♂️
