# Database Backup, Disaster Recovery & High Availability Plan

## 1. Resilience & High Availability Architecture

DayFlow uses **MongoDB Atlas** M10+ replica set clusters providing:
- **Automatic Multi-AZ Failover**: 3-node primary/secondary architecture across independent availability zones.
- **Continuous Write Invariants**: Writes use `{ w: "majority", j: true }` write concerns to prevent data loss on replica failover.
- **Connection Retry Logic**: Built-in exponential backoff in `mongodb.ts`.

---

## 2. Backup Schedules & Retention Policies

| Backup Tier | Frequency | Retention Window | Recovery Point Objective (RPO) |
|---|---|---|---|
| **Continuous Cloud Backups (Oplog)** | Continuous | 7 Days | < 1 Minute (Point-in-Time Restore) |
| **Daily Snapshots** | Every 24 Hours | 30 Days | 24 Hours |
| **Weekly Snapshots** | Sunday 00:00 UTC | 90 Days | 7 Days |
| **Monthly Offsite Archive** | 1st of month | 365 Days | 30 Days |

---

## 3. Disaster Recovery Procedures

### 3.1. Point-In-Time Recovery (PITR) Execution
In the event of accidental data corruption or logical failure:
1. Log into MongoDB Atlas Console > **Clusters** > **DayFlow-Production**.
2. Select **Backup** > **Restore**.
3. Choose **Point-in-Time** and select the timestamp immediately preceding the event.
4. Direct restore to a new staging cluster (`DayFlow-Restored-Staging`) to verify integrity before switching DNS connection strings.

### 3.2. Automated Export Dump Runbook
For offline disaster recovery validation, the engineering team executes automated dumps weekly:
```bash
mongodump --uri="$MONGODB_URI" --gzip --archive="./backups/dayflow-$(date +%Y%m%d).gz"
```

To restore from an archive:
```bash
mongorestore --uri="$MONGODB_TARGET_URI" --gzip --archive="./backups/dayflow-YYYYMMDD.gz"
```

---

## 4. Recovery Time Objective (RTO) & SLA

- **Target RTO (Service Restoration)**: < 15 Minutes
- **Target RPO (Maximum Tolerable Data Loss)**: < 1 Minute
- **Availability Target**: 99.95% uptime
