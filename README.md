# Semantic Deployment, 2027 Edition

This is an opinionated workflow for automating away some of the tedium of releasing versioned software.

It combines [SemVer](https://semver.org), [Conventional Commits](https://www.conventionalcommits.org), [GitHub Actions](https://github.com/features/actions), [Release Please](https://github.com/googleapis/release-please), [Semantic Pull Request](https://github.com/amannn/action-semantic-pull-request), and [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

The idea is the same as it was in the [2024 edition](https://github.com/zeke/semantic-deployment-in-2024): add a bit of semantic information to each pull request as you write it, then let automation take care of writing changelogs, determining version numbers, and publishing release artifacts to registries like GitHub and npm.

What's different is the credentials. In 2024 the recipe told you to make a GitHub personal access token and an npm token and paste them into your repo's secrets. In 2027 you don't need either one.

## Why?

I maintain [a lot of software packages](https://www.npmjs.com/~zeke). A lot of that maintenance is mindless work, so I always look for opportunities to automate away the mindless parts. When I worked on the [Electron](https://github.com/electron/electron) team at GitHub, we developed this semantic workflow to help manage the influx of community contributions to the project, and to remove the [human subjectivity](https://github.com/dominictarr/sentimental-versioning/blob/master/README.md) from the process of deciding how to version software.

And the stakes are higher now. Over the last couple of years, worms like Shai-Hulud have spread across npm by stealing long-lived tokens out of CI and using them to publish malware. npm and GitHub responded by revoking classic npm tokens, pushing everyone toward short-lived OIDC credentials, and adding a bunch of new guardrails. A release workflow you set up once and forget about should be built on the safe defaults.

## The ideal workflow

The contribution process works like this:

1. Contributors (and their coding agents) open pull requests, giving them titles with [semantic prefixes](https://www.conventionalcommits.org) like `fix:` and `feat:`.
1. When you merge a pull request, it's automatically added to a long-running Release pull request that accumulates changes.
1. When you're ready to cut a release, merge the Release pull request. A GitHub release is created and the package is published to npm.

That's it! You never think about version numbers again.

## What changed since 2024

| 2024                                                     | 2027                                                                                         |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| npm token stored as a repo secret                        | No npm token. Trusted publishing swaps a GitHub OIDC token for a short-lived publish token.  |
| GitHub personal access token for release-please          | The built-in `GITHUB_TOKEN`, or a GitHub App token if you want CI to run on Release PRs     |
| Repo-wide "Read and write" workflow permissions          | Read-only by default, with `permissions:` granted per job                                    |
| npm provenance was opt-in                                | Provenance is automatic when you use trusted publishing                                      |
| Actions referenced by moving tags like `@v4`             | Actions locked to exact commits in `.github/workflows/actions.lock`                          |
| `google-github-actions/release-please-action@v4`         | `googleapis/release-please-action@v5`                                                        |

The npm token change has a deadline. As of December 2025 classic npm tokens are [gone](https://github.blog/changelog/2025-12-09-npm-classic-tokens-revoked-session-based-auth-and-cli-token-management-now-available/), and granular tokens that bypass 2FA are [losing the ability to publish directly](https://github.blog/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/) around January 2027. If you're still using the 2024 recipe, your next release is probably going to fail.

## Tools

- [Semantic Versioning](https://semver.org) (aka SemVer), a methodology for applying version numbers to software.
- [Conventional Commits](https://www.conventionalcommits.org), a specification for adding human and machine readable meaning to commit messages.
- [GitHub Actions](https://github.com/features/actions), a GitHub feature for automating your work.
- [Release Please](https://github.com/googleapis/release-please), a tool that automates CHANGELOG generation, the creation of GitHub releases, and version bumps for your projects.
- [Semantic Pull Request](https://github.com/amannn/action-semantic-pull-request), a GitHub action that validates pull request titles have semantic prefixes.
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/), which lets a specific GitHub Actions workflow publish your package without a stored token.

All of these are still actively maintained as of December 2026. If release-please isn't your thing, [semantic-release](https://github.com/semantic-release/semantic-release) publishes on every merge instead of batching changes into a Release PR, and [Changesets](https://github.com/changesets/changesets) has contributors write little change files instead of relying on commit messages. It's popular for monorepos. Both support trusted publishing.

## A working example

This repo is its own demo. It's a tiny npm package called [semantic-deployment-in-2027](https://www.npmjs.com/package/semantic-deployment-in-2027) that tells you which version bump a pull request title implies:

```js
import { bump } from 'semantic-deployment-in-2027'

bump('feat: add a thing')       // 'minor'
bump('fix(parser): oops')       // 'patch'
bump('feat!: drop Node 20')     // 'major'
bump('docs: fix typo')          // null
```

Every version of it after the first was released by the workflows in [.github/workflows](.github/workflows), so you can copy them and know they work:

- [release.yml](.github/workflows/release.yml) runs release-please on every push to `main`, then publishes to npm when a release is created.
- [semantic-pull-request.yml](.github/workflows/semantic-pull-request.yml) checks pull request titles.
- [ci.yml](.github/workflows/ci.yml) runs the tests.

## Setting it up

🐢🚀 This guide caters to a Node.js crowd, but release-please supports [dozens of languages](https://github.com/googleapis/release-please#strategy-language-types-supported), and PyPI, RubyGems, and crates.io all have their own version of trusted publishing.

1. Configure your repo to only allow squash merging, and set the default commit message to _Pull request title_ (Settings > General > Pull Requests). Pick that exact option. The other ones put the PR description or the individual commit messages into the squash commit, and release-please reads those too. See the gotchas below for how I learned this.
1. In Settings > Actions > General, leave the default workflow permissions set to read-only, and check _Allow GitHub Actions to create and approve pull requests_ so release-please can open its Release PR.

   If you'd rather do both of those steps from the command line:
   ```sh
   gh api -X PATCH repos/your-name/your-repo \
     -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
     -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=BLANK
   gh api -X PUT repos/your-name/your-repo/actions/permissions/workflow \
     -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true
   ```
1. Add a [release.yml](.github/workflows/release.yml) workflow and a [semantic-pull-request.yml](.github/workflows/semantic-pull-request.yml) workflow.
1. If the package has never been published, publish the first version by hand with `npm publish`, then create a matching GitHub release (like `v0.1.0`) so release-please knows where to start counting from. npm won't let you configure trusted publishing for a package that doesn't exist yet. Run the publish from a real terminal: if you sign in to npm with a passkey, npm opens a browser window for it, and in a non-interactive shell it just fails with `EOTP`.
1. Tell npm to trust your release workflow. You can do it on the package's settings page on npmjs.com, or from the command line with npm 11.15 or newer:
   ```sh
   npx npm@latest trust github your-package --repo your-name/your-repo --file release.yml --allow-publish
   ```
1. Merge a `feat:` or `fix:` pull request, then merge the Release PR that shows up. Do it within 48 hours of the previous step, or npm will [expire the unused trust configuration](https://github.blog/changelog/2026-10-02-unvalidated-npm-trusted-publishing-configurations-now-expire/) and you'll have to create it again.

Optional hardening:

- Run `gh extension install github/gh-actions-lock` and then `gh actions-lock` to [lock every action your workflows use](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles) to an exact commit. Commit the generated `.github/workflows/actions.lock`. Dependabot keeps it up to date.
- Protect `main` with a [ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) that requires pull requests and your CI and PR title checks. This matters more than it used to, because with `GITHUB_TOKEN` the Release PR's checks wait for approval, and without a required check nothing stops you from merging before they've run. This repo's ruleset requires the `test` and `Validate PR title` checks, squash merges only, and blocks force pushes.
- Turn on [immutable releases](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases) so nobody can move a tag or swap out a release asset after the fact.
- If you want a human to sign off on every release, switch to [staged publishing](https://github.blog/changelog/2026-05-22-staged-publishing-and-new-install-time-controls-for-npm/): change `npm publish` to `npm stage publish`, use `--allow-stage-publish` instead of `--allow-publish` in the trust configuration, and approve each release with 2FA from npmjs.com or the CLI. That way a stolen CI credential can't publish anything on its own. It's not required, and this repo doesn't use it.

## Gotchas

- Educating contributors: this may still be the hardest part. Some people have never used semantic prefixes before, so they may be surprised when they open a pull request and see a failing check. You can edit the title of a PR on their behalf to make it pass. Coding agents are good at following the convention if you tell them about it in your `AGENTS.md`.
- You still gotta push a few buttons: release-please accumulates changes in a Release PR, and it's up to you to decide when to merge it. That's a feature, but it means you have to remember to go merge it.
- CI on the Release PR needs a click: PRs opened with the built-in `GITHUB_TOKEN` [don't trigger workflows automatically](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow). GitHub now creates the runs in an approval-required state, so you'll see an _Approve workflows to run_ button on the Release PR. If you have required status checks and that gets old, pass a token from a GitHub App to release-please using [actions/create-github-app-token](https://github.com/actions/create-github-app-token).
- Approving CI runs from the command line: `gh api -X POST repos/your-name/your-repo/actions/runs/RUN_ID/approve` does the same thing as the button.
- PR descriptions can bump the major version: the first PR I merged into this repo was a `feat:`, and release-please proposed 1.0.0 instead of 0.2.0. The squash commit included the PR description, the description mentioned `BREAKING CHANGE:` in passing, and that was enough for release-please to treat it as a breaking change footer. Setting the squash commit message to _Pull request title_ prevents it. If it's already happened, edit the merged PR's description to add a `BEGIN_COMMIT_OVERRIDE` block with the message you meant ([docs](https://github.com/googleapis/release-please#how-can-i-fix-release-notes)), then re-run the Release workflow.
- New versions take a few minutes to show up: npm scans each version before making it installable, and it took about 7 minutes for the very first version of this package to appear, and about 2 minutes for the next one. For a brand new package, npm also puts up a `0.0.0-stage` placeholder version while that happens. Both are expected.
- Trusted publishing is tied to the workflow filename: if you rename `release.yml`, or move the publish step into a reusable workflow, npm will reject the publish until you update the trust configuration. It also only works on GitHub-hosted runners.
- Configure setup-node properly: you still need to set `registry-url` in the [setup-node](https://github.com/actions/setup-node) step of your release workflow, and you need Node 22.14 or newer with npm 11.5.1 or newer. This repo uses Node 26.
- Use `pull_request`, not `pull_request_target`, for the title check: it works for forks, and GitHub [blocks `pull_request_target` by default](https://github.com/amannn/action-semantic-pull-request#event-triggers) in public repos starting December 2, 2026.

## For agents

See [AGENTS.md](AGENTS.md).
