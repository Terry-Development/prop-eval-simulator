# Security and privacy

This simulator runs locally and contains no accounts, analytics, external runtime scripts, broker connections, credential storage or live trade execution. The raw return sample is only exported in scenario JSON when explicitly selected. A scenario containing returns must be treated as potentially private.

Limit input files to the documented size. Never publish personal trade histories, API tokens, firm credentials, private strategy parameters or sensitive account details in issue reports or public pull requests.

If a security problem may reveal confidential data, do not include the exploit details in a public issue. Use GitHub private vulnerability reporting if it is enabled, or first request a private reporting channel from the maintainer without exposing any sensitive material. Do not test systems without permission.

Fixes should include a minimal synthetic reproduction, a regression test, and a clearly documented affected version.
