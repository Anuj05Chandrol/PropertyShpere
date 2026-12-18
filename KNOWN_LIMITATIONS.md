# Known limitations

- The map view presents coordinates and the service calculates nearby distance. Address geocoding and interactive map-provider tiles are outside the local adapter.
- Documents use a private PostgreSQL byte store. Remote object storage, malware scanning, external e-signature, real payment settlement and email or SMS delivery are outside the local adapter.
- The local contract step records explicit tenant consent. The payment demonstration supports full single-installment settlement. Deposits record custody status and amount.
- The analytics estimate capitalizes annualized rent at an assumed rate. Operating expenditure, vacancy assumptions and comparable-sales pricing are absent from that estimate.
- Resource history is preserved through state transitions. Some records have read and domain action endpoints with no general-purpose editing or deletion. Lease occupants are modeled in the database with no dedicated portal workflow.
- Login throttling is per API process. Access and refresh tokens use browser session storage. Multi-instance session throttling and HTTP-only token storage would require additional production hardening.
- Restore validation uses a scratch database and synthetic data. The local setup assumes private loopback access. Public hosting, external deployment and remote source control are outside the requested scope.
- The assessment evidence index lists coverage and outstanding evidence separately for each assessment.
