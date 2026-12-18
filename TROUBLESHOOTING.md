# Troubleshooting

See the [troubleshooting table](docs/operations/troubleshooting.md). Start with `docker compose ps -a`, then inspect the relevant service with `docker compose logs <service>`. Match failed API responses with the logged request ID.
