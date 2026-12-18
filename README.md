# PropertySphere

Local property listings, rental lifecycle and facility management. Renters can find homes, request visits, apply and access a tenancy. Owners and brokers manage listings and leasing. Facility managers process assigned maintenance work. Administrators can inspect audit records and retry failed notification jobs.

## Run the local stack

Use Node.js 24, Python 3.11 or newer, Docker Desktop with Compose v2, and PowerShell. From this folder:

```powershell
./scripts/setup.ps1
docker compose up -d --build --wait
docker compose run --rm migrate npm run migrate -- --seed
```

Open [the rental catalog](http://127.0.0.1:3100) or [Swagger UI](http://127.0.0.1:4000/api/docs). See [installation](INSTALLATION.md) for local dependencies and optional HTTPS.

| Role | Synthetic login |
| --- | --- |
| Property owner | owner@propertysphere.test |
| Broker | broker@propertysphere.test |
| Prospective tenant | prospect@propertysphere.test |
| Active tenant | tenant@propertysphere.test |
| Facility manager | facility@propertysphere.test |
| Administrator | admin@propertysphere.test |

The shared synthetic password is `LocalDemo-2026!` unless the seed run uses DEMO_PASSWORD. The active tenant starts with a lease, deposit, outstanding rent and a maintenance record.

- [User guide](USER_GUIDE.md)
- [Developer guide](DEVELOPER_GUIDE.md)
- [Assessment completion matrix](ASSESSMENT_COMPLETION_MATRIX.md)
- [Evidence index](evidence/MASTER_EVIDENCE_INDEX.md)
- [Known limitations](KNOWN_LIMITATIONS.md)
