# CV transport and release

Run `bash release.sh <full-git-revision>` from the server's Compose directory with the matching Compose labels. The script requires an existing app with its data volume. It checks the image revision, warms the public pages in a temporary worker, then replaces only the app. A failed warmup leaves the live container running. Compose recreation can briefly interrupt requests.

The CV compression middleware prefers Brotli. TLS resumption is handled by the shared Traefik instance. Check it with a TLS 1.3 client capable of reusing a session ticket on a second connection. Keep session material out of logs.

## HTTP/3 maintenance

The example is a fragment for the shared static configuration. It is never loaded by the CV container. The current host-network proxy binds TCP 443 directly. Enabling HTTP/3 also binds UDP 443 for all TLS routers on this entry point.

1. Coordinate a maintenance window for the shared proxy. Record current health checks, save the static configuration and confirm that UDP 443 is free and allowed through the host and provider firewalls.
2. Merge only the http3 setting from the example into the existing websecure entry. Preserve certificates, providers and other routes. Validate the candidate in isolation with the deployed Traefik version.
3. Restart the proxy in the approved window. Verify existing services, HTTP redirects, TLS, HTTP/2 and the HTTP/3 advertisement. Use an external HTTP/3 client with fallback disabled to verify a real QUIC response.
4. If any existing checks fail or UDP is unavailable, restore the saved static configuration and restart the proxy. Recheck all affected services.
