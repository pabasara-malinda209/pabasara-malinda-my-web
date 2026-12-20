# LiteLLM virtual keys (optional server)
This is a local Docker Compose starter, not deployed or connected to the Cloudflare Worker. Requires Docker and a host that can run containers. Cloudflare Workers cannot run this Compose stack.

Create a local .env in this directory with POSTGRES_PASSWORD (a long URL-safe random password), LITELLM_MASTER_KEY (a long random value starting with sk-), and OPENROUTER_API_KEY. Never commit or share these values. Use a dedicated OpenRouter key with spending limits. Review and pin container versions before production deployment.

Run `docker compose up -d` from this directory. The proxy is bound to localhost:4000. Check container logs if startup fails. Keep the database volume backed up.

Using the master key on the server only, call POST /user/new to create a user, then POST /key/generate with user_id, models ["studio-free"], and appropriate budget and rate limits. See https://docs.litellm.ai/docs/proxy/virtual_keys for the supported fields and management endpoints. The master key must never be sent to a browser. Key management and budget enforcement must be tested before exposing the proxy.

Production integration is not yet implemented: host the proxy over HTTPS with restricted access, authenticate website users, map each verified user to a virtual key, store keys securely, and enforce authorization for all management actions. The existing Worker still uses its direct AI provider configuration. Do not expose the proxy or enable public AI access before these steps are complete.
