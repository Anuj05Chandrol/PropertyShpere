# Local monitoring

Use the production-like Compose overlay to start Prometheus. The scrape targets are internal service names on the Compose network. Visit localhost port 9090 and query propertysphere_http_requests_total or propertysphere_processing_requests_total. Track sustained error counts and inspect API readiness during a database or Redis outage.
