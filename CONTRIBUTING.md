# Contributing

Contributions should solve reproducible problems or improve the tool's functionality, reliability, accessibility or documentation. Discuss major changes in an issue first so that work is coordinated.

1. Look at the existing issues and [roadmap](docs/roadmap.md) to avoid duplication.
2. Fork or create a branch of the repository.
3. Make a focused change. Preserve current model semantics unless the change explicitly describes a new assumption or mode.
4. Run `npm test`. Add tests for behavioral changes. Regenerate `standalone.html` with `npm run build:standalone` if you changed the browser app or engine.
5. Open a pull request explaining the problem, change, evidence and tests.

AI-assisted development is welcome when the author understands, reviews, and tests the submitted changes. Mention substantive AI assistance in the PR. Use your own account and represent your work accurately. Please avoid automated, irrelevant, or duplicate submissions.

Use synthetic fixtures, or verify the license and privacy of any data or other assets you include. Never commit API keys, access tokens, trade account information, confidential strategy rules or real personal trading histories.

Reviewers should evaluate contributions by their correctness and usefulness. Maintainers may request changes or decline submissions that do not meet these standards.
