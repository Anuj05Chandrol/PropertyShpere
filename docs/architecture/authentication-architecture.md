# Authentication architecture

Login verifies a salted password hash and creates a durable session. Every authorized request verifies the access JWT and reads the associated session and current role. Refresh atomically revokes the previous session and issues a replacement. The application reloads the holder’s role at the next refresh. Role, ownership and tenancy checks are evaluated inside service queries.

See [the authentication sequence](../diagrams/authentication-flow.mmd).
