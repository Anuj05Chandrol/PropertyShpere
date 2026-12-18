# API documentation

Swagger UI is available at [the local documentation page](http://127.0.0.1:4000/api/docs). Import [the Postman collection](docs/api/PropertySphere.postman_collection.json) and use its login request to populate the access token. The [OpenAPI contract](docs/api/openapi.json) is generated from the collection and action definitions.

| Request | Example |
| --- | --- |
| Search listings | GET /api/v1/public/listings?city=Bengaluru&bedrooms=2 |
| Login | POST /api/v1/auth/login with email and password |
| Create inquiry | POST /api/v1/actions/inquiry with listing_id and message |
| Review application | POST /api/v1/actions/review with id and status |
| Activate lease | POST /api/v1/actions/activate with lease id |
| Record a sandbox payment | POST /api/v1/payments/sandbox with schedule_id |
| Get maintenance records | GET /api/v1/maintenance?page=1&limit=12 |

Supply `Authorization: Bearer <accessToken>` for private routes. Refresh rotates the refresh token and revokes the old session. Responses contain data and optionally pagination metadata. Errors include a message and request ID. Invalid input returns 422, authentication failures return 401, role-denied actions return 403, unavailable records return 404 and invariant conflicts return 409. Unavailable analytics or location processing returns 503.

The webhook accepts a lowercase hex HMAC-SHA256 over the exact bytes `timestamp + "." + payload`. Send X-Webhook-Timestamp as Unix seconds and X-Webhook-Signature as the HMAC. The API rejects stale timestamps, duplicate identifiers with altered content and amount mismatches.
