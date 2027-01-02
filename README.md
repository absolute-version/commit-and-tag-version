# Commit and Tag Version

> **`commit-and-tag-version` is a fork of `standard-version`**. Because of maintainer availability, `standard-version` was [deprecated on 15th May 2022](https://github.com/conventional-changelog/standard-version/pull/907). The previous maintainer recommends [release-please](https://github.com/googleapis/release-please) as an alternative for those who are using GitHub actions. This fork exists for those who can't switch to `release-please`, or who would like to continue using `standard-version`.

> **`Can I simply swap the library to migrate?`** To migrate, you can drop in `commit-and-tag-version` in place of `standard-version`. There are no changes in 9.5.0, other than to add the package.json config key `commit-and-tag-version` (the previous configuration key `standard-version` will still work). 10.x drops support for deprecated node versions, 11.x is a formatting change if you're relying on the exact markdown format in the changelog, and 12.x drops support for node 14/16.

> **`Why was it renamed commit-and-tag-version?`**. I didn't want to scope the package or name it `standard-version-fork`, and it was a good opportunity to make the purpose of the tool clearer. I also wanted to distinguish it from the other tool in this organisation, [`absolute-version`](https://github.com/absolute-version/absolute-version-js), which just prints version information for pre-releases.

A utility for versioning using [semver](https://semver.org/) and CHANGELOG generation powered by [Conventional Commits](https://conventionalcommits.org).

![ci](https://github.com/absolute-version/commit-and-tag-version/workflows/ci/badge.svg)
[![NPM version](https://img.shields.io/npm/v/commit-and-tag-version.svg)](https://www.npmjs.com/package/commit-and-tag-version)
[![codecov](https://codecov.io/gh/absolute-version/commit-and-tag-version/branch/master/graph/badge.svg?token=J7zMN7vTTd)](https://codecov.io/gh/absolute-version/commit-and-tag-version)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-yellow.svg)](https://conventionalcommits.org)
[![Community slack](http://devtoolscommunity.herokuapp.com/badge.svg)](http://devtoolscommunity.herokuapp.com)

_Having problems? Want to contribute? Join us on the [node-tooling community Slack](http://devtoolscommunity.herokuapp.com)_.

- [Commit and Tag Version](#commit-and-tag-version)
  - [How It Works:](#how-it-works)
  - [`bumpFiles`, `packageFiles` and `updaters`](#bumpfiles-packagefiles-and-updaters)
  - [Maven Support (Java/Kotlin)](#maven-support-javakotlin)
  - [Gradle Support (Java/Kotlin)](#gradle-support-javakotlin)
  - [.NET Support](#net-support)
  - [YAML Support](#yaml-support)
  - [OpenAPI Support](#openapi-support)
  - [Python Support](#python-support)
  - [Installing `commit-and-tag-version`](#installing-commit-and-tag-version)
    - [As a local `npm run` script](#as-a-local-npm-run-script)
    - [As global `bin`](#as-global-bin)
    - [Using `npx`](#using-npx)
  - [Configuration](#configuration)
    - [Customizing CHANGELOG Generation](#customizing-changelog-generation)
    - [Deeper customization](#deeper-customization)
  - [CLI Usage](#cli-usage)
    - [First Release](#first-release)
    - [Cutting Releases](#cutting-releases)
    - [Release as a Pre-Release](#release-as-a-pre-release)
    - [Release as a Target Type Imperatively (`npm version`-like)](#release-as-a-target-type-imperatively-npm-version-like)
    - [Prevent Git Hooks](#prevent-git-hooks)
    - [Custom Config Path](#custom-config-path)
    - [Signing Commits and Tags](#signing-commits-and-tags)
    - [Lifecycle Scripts](#lifecycle-scripts)
    - [Skipping Lifecycle Steps](#skipping-lifecycle-steps)
    - [Committing Generated Artifacts in the Release Commit](#committing-generated-artifacts-in-the-release-commit)
    - [Dry Run Mode](#dry-run-mode)
    - [Prefix Tags](#prefix-tags)
    - [Tag replacement](#tag-replacement)
    - [Generate changelogs for old releases](#generate-changelogs-for-old-releases)
    - [CLI Help](#cli-help)
  - [Code Usage](#code-usage)
  - [FAQ](#faq)
    - [How is `commit-and-tag-version` different from `semantic-release`?](#how-is-commit-and-tag-version-different-from-semantic-release)
    - [How can I run `commit-and-tag-version` in CI?](#how-can-i-run-commit-and-tag-version-in-ci)
    - [Should I always squash commits when merging PRs?](#should-i-always-squash-commits-when-merging-prs)
    - [Can I use `commit-and-tag-version` for additional metadata files, languages or version files?](#can-i-use-commit-and-tag-version-for-additional-metadata-files-languages-or-version-files)
      - [Custom `updater`s](#custom-updaters)
        - [`readVersion(contents = string): string`](#readversioncontents--string-string)
        - [`writeVersion(contents = string, version: string): string`](#writeversioncontents--string-version-string-string)
  - [License](#license)

### How It Works

1. Follow the [Conventional Commits Specification](https://conventionalcommits.org) in your repository.
2. When you're ready to release, run `commit-and-tag-version`.

`commit-and-tag-version` will then do the following:

1. Retrieve the current version of your repository by looking at `packageFiles`[[1]](#bumpfiles-packagefiles-and-updaters), falling back to the last `git tag`.
2. `bump` the version in `bumpFiles`[[1]](#bumpfiles-packagefiles-and-updaters) based on your commits.
3. Generates a `changelog` based on your commits (uses [conventional-changelog](https://github.com/conventional-changelog/conventional-changelog) under the hood).
4. Creates a new `commit` including your `bumpFiles`[[1]](#bumpfiles-packagefiles-and-updaters) and updated CHANGELOG.
5. Creates a new `tag` with the new version number.

### `bumpFiles`, `packageFiles` and `updaters`

`commit-and-tag-version` uses a few key concepts for handling version bumping in your project.

- **`packageFiles`** – User-defined files where versions can be read from _and_ be "bumped".
  - Examples: `package.json`, `manifest.json`
  - In most cases (including the default), `packageFiles` are a subset of `bumpFiles`.
- **`bumpFiles`** – User-defined files where versions should be "bumped", but not explicitly read from.
  - Examples: `package-lock.json`, `npm-shrinkwrap.json`
- **`updaters`** – Simple modules used for reading `packageFiles` and writing to `bumpFiles`.

By default, `commit-and-tag-version` assumes you're working in a NodeJS based project... because of this, for the majority of projects you might never need to interact with these options.

That said, if you find your self asking [How can I use commit-and-tag-version for additional metadata files, languages or version files?](#can-i-use-commit-and-tag-version-for-additional-metadata-files-languages-or-version-files) – these configuration options will help!

### Maven Support (Java/Kotlin)

If you are using Maven, then just point to your `pom.xml` file.

```sh
commit-and-tag-version --packageFiles pom.xml --bumpFiles pom.xml
```

### Gradle Support (Java/Kotlin)

If you are using Gradle, then just point to your `build.gradle` file (or `build.gradle.kts` if using Kotlin DSL).

```sh
commit-and-tag-version --packageFiles build.gradle --bumpFiles build.gradle
```

### .NET Support

If you are using .NET with `.csproj` files.
This is going to read and update only the `<Version>` tag in the file.

```sh
commit-and-tag-version --packageFiles <YOUR-PROJECT-NAME>.csproj --bumpFiles <YOUR-PROJECT-NAME>.csproj
```

### YAML Support

If you are using YAML files.
This is going to read and update only the `version:` tag in the file.

```sh
commit-and-tag-version --packageFiles file.yaml --bumpFiles file.yaml
```

### OpenAPI Support

If you are using OpenAPI, then just point to your `openapi.yaml` file.

```sh
commit-and-tag-version --packageFiles openapi.yaml --bumpFiles openapi.yaml
```

### Python Support

If you are using Python **_with Poetry_**, then point to your `pyproject.toml` file.

```sh
commit-and-tag-version --packageFiles pyproject.toml --bumpFiles pyproject.toml
```

## Installing `commit-and-tag-version`

### As a local `npm run` script

Install and add to `devDependencies`:

```
npm i --save-dev commit-and-tag-version
```

Add an [`npm run` script](https://docs.npmjs.com/cli/run-script) to your `package.json`:

```json
{
  "scripts": {
    "release": "commit-and-tag-version"
  }
}
```

Now you can use `npm run release` in place of `npm version`.

This has the benefit of making your repo/package more portable, so that other developers can cut releases without having to globally install `commit-and-tag-version` on their machine.

### As global `bin`

Install globally (add to your `PATH`):

```
npm i -g commit-and-tag-version
```

Now you can use `commit-and-tag-version` in place of `npm version`.

This has the benefit of allowing you to use `commit-and-tag-version` on any repo/package without adding a dev dependency to each one.

### Using `npx`

As of `npm@5.2.0`, `npx` is installed alongside `npm`. Using `npx` you can use `commit-and-tag-version` without having to keep a `package.json` file by running: `npx commit-and-tag-version`.

This method is especially useful when using `commit-and-tag-version` in non-JavaScript projects.

## Configuration

You can configure `commit-and-tag-version` either by:

1. Placing a `commit-and-tag-version` stanza in your `package.json` (assuming
   your project is JavaScript).

   > Note for users who have migrated to
   > `commit-and-tag-version` from `standard-version`: the previous package.json configuration key of `standard-version` will still work.

2. Creating a `.versionrc`, `.versionrc.json`, `.versionrc.js`, `.versionrc.cjs` or `.versionrc.mjs`.

- If you are using a `.versionrc.js`, `.versionrc.cjs` or `.versionrc.mjs` your default export must be a configuration object, or a function returning a configuration object. Both CommonJS and ES module configs are supported.

You can also set command-line options in either configuration location. The
[conventional-changelog-config-spec](https://github.com/conventional-changelog/conventional-changelog-config-spec/)
describes shared changelog options, not tool-specific options such as [`skip`](#skipping-lifecycle-steps).

### Customizing CHANGELOG Generation

By default, `commit-and-tag-version` uses the [conventionalcommits preset](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-conventionalcommits).

This preset adheres closely to the [conventionalcommits.org](https://www.conventionalcommits.org) specification.

If you want to use a different preset (for example `--preset angular`), you can install its package (for example `conventional-changelog-angular`). Presets must use the modern conventional-changelog preset interface (a factory function, used by presets released since mid-2023).

Suppose you're using GitLab, rather than GitHub, you might modify the following variables:

- `commitUrlFormat`: the URL format of commit SHAs detected in commit messages.
- `compareUrlFormat`: the URL format used to compare two tags.
- `issueUrlFormat`: the URL format used to link to issues.

Making these URLs match GitLab's format, rather than GitHub's.

### Overriding the changelog context

The values the changelog template renders from can be overridden with the
`context` option. For example, to generate a changelog without link markup:

```json
{
  "commit-and-tag-version": {
    "context": {
      "linkCompare": false,
      "linkReferences": false
    }
  }
}
```

`linkCompare` controls the link on the version heading, and `linkReferences`
controls the commit hash and `closes #123` links. The `version` key is overwritten by commit-and-tag-version, any other key is passed to the
[conventional-changelog writer context](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-writer)
unchanged.

### Deeper customization

You can override both [parser](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-commits-parser) and [writer](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-writer) options (they will be merged into the preset we just mentioned). As an example, to list commits in the order that they were committed:

```json
{
  "commit-and-tag-version": {
    "writerOpts": {
      "commitsSort": false
    }
  }
}
```

`parser` and `writer` are accepted as aliases of `parserOpts` and `writerOpts`, matching the shape of presets built on conventional-changelog 7+, so such a preset can be used directly as the configuration (e.g. `commit-and-tag-version --config ./my-preset.js`). If both are set, `parserOpts`/`writerOpts` take precedence.

You can also pass commit-fetch options through to conventional-changelog via `gitRawCommitsOpts` (or the modern `commits` alias). This is useful for including extra git fields such as author name/email so a custom writer template can render them (#197):

```js
export default {
  gitRawCommitsOpts: {
    format:
      '%B%n-hash-%n%H%n-gitTags-%n%d%n-committerDate-%n%ci%n-authorName-%n%an%n-authorEmail-%n%ae',
  },
  writerOpts: {
    // commit.authorName / commit.authorEmail are then available
  },
};
```

`commits` is accepted as an alias of `gitRawCommitsOpts`. If both are set, `gitRawCommitsOpts` takes precedence. Lifecycle-owned fields (`path`, and `merges` for changelog generation) always win over user overrides.

Custom writer templates must be render functions rather than Handlebars strings; see the [v13 migration guide](MIGRATION.md#custom-writer-templates-use-render-functions). The official [`@conventional-changelog/template`](https://conventional-changelog.js.org/template/) helpers are re-exported from this package, so they can be imported without installing anything else — including under strict package managers such as pnpm:

```js
import { words } from 'commit-and-tag-version/template';

function commitPartial(_context, commit) {
  return words(commit.subject || commit.header, commit.shortHash);
}

export default { writerOpts: { commitPartial } };
```

## CLI Usage

> **NOTE:** To pass nested configurations to the CLI without defining them in the `package.json` use dot notation as the parameters `e.g. --skip.changelog`.

Unknown command line options, such as `--dryrun` instead of `--dry-run`, are rejected before anything is changed. The part after the dot, as in `--skip.changelog`, is not checked. If your own configuration script reads extra arguments from `process.argv`, put them after `--`.

### First Release

To generate your changelog for your first release, simply do:

```sh
# npm run script
npm run release -- --first-release
# global bin
commit-and-tag-version --first-release
# npx
npx commit-and-tag-version --first-release
```

This will tag a release **without bumping the version `bumpFiles`[1](<>)**.

When you are ready, push the git tag and `npm publish` your first release. \o/

### Cutting Releases

If you typically use `npm version` to cut a new release, do this instead:

```sh
# npm run script
npm run release
# or global bin
commit-and-tag-version
```

As long as your git commit messages are conventional and accurate, you no longer need to specify the semver type - and you get CHANGELOG generation for free! \o/

After you cut a release, you can push the new git tag and `npm publish` (or `npm publish --tag next`) when you're ready.

### Release as a Pre-Release

Use the flag `--prerelease` to generate pre-releases:

Suppose the last version of your code is `1.0.0`, and your code to be committed has patched changes. Run:

```bash
# npm run script
npm run release -- --prerelease
```

This will tag your version as: `1.0.1-0`.

If you want to name the pre-release, you specify the name via `--prerelease <name>`.

For example, suppose your pre-release should contain the `alpha` prefix:

```bash
# npm run script
npm run release -- --prerelease alpha
```

This will tag the version as: `1.0.1-alpha.0`

#### Prerelease Tag Collision Avoidance

When cutting a prerelease with `--prerelease`, `commit-and-tag-version` automatically checks existing git tags (respecting your `tagPrefix` configuration) for the same base version and prerelease channel. If a tag already exists, the numeric suffix is automatically incremented to avoid conflicts.

For example, if you're working with multiple prerelease channels simultaneously:

```bash
commit-and-tag-version --prerelease xyz  # Creates v1.4.3-xyz.0
commit-and-tag-version --prerelease abc  # Creates v1.4.3-abc.0
commit-and-tag-version --prerelease xyz  # Creates v1.4.3-xyz.1 (auto-incremented)
```

This behavior applies to both named prereleases (e.g., `-alpha.0`, `-beta.1`) and unnamed prereleases (e.g., `-0`, `-1`), ensuring that you can safely cut multiple prerelease versions without encountering git tag conflicts.

#### What Each Changelog Section Covers

Each release's changelog section starts where the previous release ended, and which earlier release counts as "previous" depends on what you are releasing:

- A stable release covers everything since the last stable release, including changes that already appeared in prereleases.
- A prerelease covers everything since the most recent tag that is either a stable release or a prerelease with the same name. Prereleases with other names are ignored.

For example, starting from `v1.0.0`:

```bash
# feat: add a
commit-and-tag-version --prerelease alpha  # v1.1.0-alpha.0 lists "add a"
# feat: add b
commit-and-tag-version --prerelease alpha  # v1.1.0-alpha.1 lists "add b" only
# fix: correct c
commit-and-tag-version --prerelease beta   # v1.1.0-beta.0 lists a, b and c: it is the first beta
commit-and-tag-version                     # v1.1.0 lists a, b and c
```

The compare link in each heading starts from the same tag, so `v1.1.0-alpha.1` links to `v1.1.0-alpha.0...v1.1.0-alpha.1` and `v1.1.0` links to `v1.0.0...v1.1.0`.

Unnamed prereleases (e.g., `-0`, `-1`) are treated as sharing one name.

#### Keeping Prereleases out of a Final Changelog

`commit-and-tag-version` does not currently provide a general-purpose option to
ignore every intermediary prerelease tag when generating a final release
changelog. The `releaseCount` option controls how many release sections are
generated; it does not exclude prerelease tags.

To keep a final changelog based on the previous stable release, maintain a
dedicated prerelease branch and merge the stable branch into it as product
changes land. Cut prereleases only from that branch, keeping their tagged
release commits unreachable from the stable branch. When the code is ready, cut
the stable release from the stable branch without merging the prerelease branch
back. If product changes exist only on the prerelease branch, transfer those
changes selectively instead of bringing its generated prerelease versions,
changelog entries, or release commits into stable history.

Avoid deleting prerelease tags locally, cutting the stable release, and then
fetching the tags again. That workaround makes changelog generation depend on
an incomplete local tag set, can affect tag-derived version calculations, and
temporarily puts local and remote tag state out of sync. Keeping the tags intact
and using separate branch histories makes the release inputs reproducible.

### Release as a Target Type Imperatively (`npm version`-like)

To forgo the automated version bump use `--release-as` with the argument `major`, `minor` or `patch`.

Suppose the last version of your code is `1.0.0`, you've only landed `fix:` commits, but
you would like your next release to be a `minor`. Simply run the following:

```bash
# npm run script
npm run release -- --release-as minor
# Or
npm run release -- --release-as 1.1.0
```

You will get version `1.1.0` rather than what would be the auto-generated version `1.0.1`.

> **NOTE:** you can combine `--release-as` and `--prerelease` to generate a release. This is useful when publishing experimental feature(s).

### Prevent Git Hooks

If you use git hooks, like pre-commit, to test your code before committing, you can prevent hooks from being verified during the commit step by passing the `--no-verify` option:

```sh
# npm run script
npm run release -- --no-verify
# or global bin
commit-and-tag-version --no-verify
```

### Custom Config Path

Specify a custom path to the configuration file using the `--config` option

```sh
commit-and-tag-version --config ./path/to/.versionrc.js

# or using alias
commit-and-tag-version -c ./path/to/.versionrc.js
```

All config file formats can be used:

```sh
commit-and-tag-version -c ./path/to/.versionrc[.js|.cjs|.mjs|.json]
```

Pass `--config` / `-c` multiple times to merge configuration files. Files are
applied in order, and later files override earlier ones. Option names are normalized
to camelCase before merging, so `tagPrefix` and `tag-prefix` refer to the same option.
Nested objects such as `skip` and `scripts` are shallow-merged, but arrays such as
`types` and `bumpFiles` are replaced, not combined. Explicit command-line options
still take precedence over configuration files. If an explicitly specified config
file cannot be found, a warning is printed and the remaining files are still loaded.
This is useful in a monorepo when each package has a small local config and shares
common settings from the repo root:

```sh
commit-and-tag-version \
  -c ../../.versionrc.json \
  -c ./.versionrc.json
```

### Signing Commits and Tags

If you have your GPG key set up, add the `--sign` or `-s` flag to your `commit-and-tag-version` command.

### Signed-off-by trailer

To add the "Signed-off-by" trailer to the commit message add the `--signoff` flag to your `commit-and-tag-version` command.

### Lifecycle Scripts

`commit-and-tag-version` supports lifecycle scripts. These allow you to execute your
own supplementary commands during the release. The following
hooks are available and execute in the order documented:

- `prerelease`: executed before anything happens. If the `prerelease` script returns a
  non-zero exit code, versioning will be aborted, but it has no other effect on the
  process.
- `prebump`/`postbump`: executed before and after the version is bumped. If the `prebump`
  script returns a version #, it will be used rather than
  the version calculated by `commit-and-tag-version`.
- `prechangelog`/`postchangelog`: executes before and after the CHANGELOG is generated.
- `precommit`/`postcommit`: called before and after the commit step.
- `pretag`/`posttag`: called before and after the tagging step.

Simply add the following to your package.json to configure lifecycle scripts:

```json
{
  "commit-and-tag-version": {
    "scripts": {
      "prebump": "echo 9.9.9"
    }
  }
}
```

As an example to change from using GitHub to track your items to using your projects Jira use a
`postchangelog` script to replace the url fragment containing '<https://github.com/`myproject`/issues/>'
with a link to your Jira - assuming you have already installed [replace](https://www.npmjs.com/package/replace)

```json
{
  "commit-and-tag-version": {
    "scripts": {
      "postchangelog": "replace 'https://github.com/myproject/issues/' 'https://myjira/browse/' CHANGELOG.md"
    }
  }
}
```

### Skipping Lifecycle Steps

To skip a lifecycle step (`bump`, `changelog`, `commit`, or `tag`), set it to
`true` under `skip`. For example, add this to `.versionrc.json` to skip changelog
generation:

```json
{
  "skip": {
    "changelog": true
  }
}
```

For `package.json`, put the same `skip` object inside `commit-and-tag-version`:

```json
{
  "commit-and-tag-version": {
    "skip": {
      "changelog": true
    }
  }
}
```

To set the same option on the command line, use `commit-and-tag-version --skip.changelog`.

When the `bump` step is skipped, no files are updated and the remaining steps use the current version. If you also pass an explicit version with `--release-as` (e.g. `--skip.bump --release-as 1.5.0`), the changelog, commit and tag use that version instead.

### Committing Generated Artifacts in the Release Commit

If you want to commit generated artifacts in the release commit, you can use the `--commit-all` or `-a` flag. You will need to stage the artifacts you want to commit, so your `release` command could look like this:

```json
{
  "commit-and-tag-version": {
    "scripts": {
      "prerelease": "webpack -p --bail && git add <file(s) to commit>"
    }
  }
}
```

```json
{
  "scripts": {
    "release": "commit-and-tag-version -a"
  }
}
```

To stage and commit every change in the working tree instead, use the `--stage-all` flag (or `"stageAll": true` in your configuration). It runs `git add --all` before the release commit.

> [!WARNING]
> `--stage-all` puts every modified, deleted and untracked (but not ignored) file in the release commit, including changes you did not mean to release. Check `git status` first, or prefer `--commit-all` with the files you stage yourself.

### Dry Run Mode

running `commit-and-tag-version` with the flag `--dry-run` allows you to see what
commands would be run, without committing to git or updating files.

```sh
# npm run script
npm run release -- --dry-run
# or global bin
commit-and-tag-version --dry-run
```

### Prefix Tags

Tags are prefixed with `v` by default. If you would like to prefix your tags with something else, you can do so with the `-t` flag.

```sh
commit-and-tag-version -t @scope/package\@
```

This will prefix your tags to look something like `@scope/package@2.0.0`

If you do not want to have any tag prefix you can use the `-t` flag and provide it with an **empty string** as value.

> Note: simply -t or --tag-prefix without any value will fallback to the default 'v'

### Release commit and tag messages

Use `releaseCommitMessageFormat` to set both the release commit message and the
annotated tag message. For example, in `.versionrc.json`:

```json
{
  "tagPrefix": "release-",
  "releaseCommitMessageFormat": "Release {{currentTag}}"
}
```

For version `1.2.3`, this creates the tag `release-1.2.3` and uses `Release 1.2.3`
for both messages. The only placeholder is `{{currentTag}}`. It expands to the
version without the tag prefix. The format cannot insert the changelog contents.

You can also pass `--releaseCommitMessageFormat "Release {{currentTag}}"` on the
command line.

### Tag replacement

If you've already run `commit-and-tag-version` when creating your release, you may want to alter the release content and changelog without bumping
the version, by using `commit-and-tag-version --skip.bump`. By default, tagging with an already existing tag make `git` fails.
You can add the `--tag-force` flag to make use of `-f` option when calling `git tag`, then the existing version tag will be replaced.

### Generate changelogs for old releases

Normally only the changelog for the last release will be generated and prepended to the `changelog.md`. If you want to generate changelogs for previous releases you can do so by setting the `releaseCount` option like described [here](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-core#releasecount).

When setting releaseCount=0 the whole changelog gets regenerated and replaced.

You can set the option either in the`.versionrc` file or inside `package.json` like below

```json
//.versionrc
{
  "releaseCount": 0
}

//package.json

"commit-and-tag-version": {
  "releaseCount": 0
}
```

### CLI Help

```sh
# npm run script
npm run release -- --help
# or global bin
commit-and-tag-version --help
```

## Code Usage

```js
const commitAndTagVersion = require('commit-and-tag-version');

// Options are the same as command line, except camelCase
// commitAndTagVersion returns a Promise
commitAndTagVersion({
  noVerify: true,
  infile: 'docs/CHANGELOG.md',
  silent: true,
})
  .then(() => {
    // commit-and-tag-version is done
  })
  .catch((err) => {
    console.error(`commit-and-tag-version failed with message: ${err.message}`);
  });
```

_TIP: Use the `silent` option to prevent `commit-and-tag-version` from printing to the `console`._

## FAQ

### How is `commit-and-tag-version` different from `semantic-release`?

[`semantic-release`](https://github.com/semantic-release/semantic-release) is described as:

> semantic-release automates the whole package release workflow including: determining the next version number, generating the release notes and publishing the package.

While both are based on the same foundation of structured commit messages, `commit-and-tag-version` takes a different approach by handling versioning, changelog generation, and git tagging for you **without** automatic pushing (to GitHub) or publishing (to an npm registry). Use of `commit-and-tag-version` only affects your local git repo - it doesn't affect remote resources at all. After you run `commit-and-tag-version`, you can review your release state, correct mistakes and follow the release strategy that makes the most sense for your codebase.

We think they are both fantastic tools, and we encourage folks to use `semantic-release` instead of `commit-and-tag-version` if it makes sense for their use-case.

### How can I run `commit-and-tag-version` in CI?

Run the version bump **before** creating a GitHub or GitLab release. By default, `commit-and-tag-version` creates a local commit and an annotated tag.

For example, start a manual job from a clean checkout of `main` with the full history and tags so the changelog can start at the previous release. Configure Git's `user.name` and `user.email` for the job. If the job can push to `main` and create tags, use the [local npm script](#as-a-local-npm-run-script):

```sh
npm ci
npm run release
git push --atomic --follow-tags origin HEAD:refs/heads/main
```

[`--atomic`](https://git-scm.com/docs/git-push) requires server support. If another commit lands on `main` and the branch update is rejected, the release tag won't be pushed either. Restart the job from the updated branch.

After the push succeeds, create the GitHub or GitLab release using the existing tag on the release commit (`git describe --exact-match HEAD`).

### Should I always squash commits when merging PRs?

The instructions to squash commits when merging pull requests assumes that **one PR equals, at most, one feature or fix**.

If you have multiple features or fixes landing in a single PR and each commit uses a structured message, then you can do a standard merge when accepting the PR. This will preserve the commit history from your branch after the merge.

Although this will allow each commit to be included as separate entries in your CHANGELOG, the entries will **not** be able to reference the PR that pulled the changes in because the preserved commit messages do not include the PR number.

For this reason, we recommend keeping the scope of each PR to one general feature or fix. In practice, this allows you to use unstructured commit messages when committing each little change and then squash them into a single commit with a structured message (referencing the PR number) once they have been reviewed and accepted.

### Can I use `commit-and-tag-version` for additional metadata files, languages or version files?

You can configure multiple `bumpFiles` and `packageFiles`:

1. Specify a custom `bumpFile` "`filename`", this is the path to the file you want to "bump"
2. Specify the `bumpFile` "`updater`", this is _how_ the file will be bumped.
   a. If you're using a common type, you can use one of `commit-and-tag-version`'s built-in `updaters` by specifying a `type`.
   b. If your using an less-common version file, you can create your own `updater`.

```js
// .versionrc
{
  "bumpFiles": [
    {
      "filename": "MY_VERSION_TRACKER.txt",
      // The `plain-text` updater assumes the file contents represents the version.
      "type": "plain-text"
    },
    {
      "filename": "a/deep/package/dot/json/file/package.json",
      // The `json` updater assumes the version is available under a `version` key in the provided JSON document.
      "type": "json"
    },
    {
      "filename": "VERSION_TRACKER.json",
      //  See "Custom `updater`s" for more details.
      "updater": "commit-and-tag-version-updater.js"
    }
  ]
}
```

If using `.versionrc.js` as your configuration file, the `updater` may also be set as an object, rather than a path:

```js
// .versionrc.js
const tracker = {
  filename: 'VERSION_TRACKER.json',
  updater: require('./path/to/custom-version-updater'),
};

module.exports = {
  bumpFiles: [tracker],
  packageFiles: [tracker],
};
```

#### Custom `updater`s

An `updater` is expected to be a Javascript module with _atleast_ two methods exposed: `readVersion` and `writeVersion`.

##### `readVersion(contents = string): string`

This method is used to read the version from the provided file contents.

The return value is expected to be a semantic version string.

##### `writeVersion(contents = string, version: string): string`

This method is used to write the version to the provided contents.

The return value will be written directly (overwrite) to the provided file.

---

Let's assume our `VERSION_TRACKER.json` has the following contents:

```json
{
  "tracker": {
    "package": {
      "version": "1.0.0"
    }
  }
}
```

An acceptable `commit-and-tag-version-updater.js` would be:

```js
// commit-and-tag-version-updater.js
const stringifyPackage = require('stringify-package');
const detectIndent = require('detect-indent');
const detectNewline = require('detect-newline');

module.exports.readVersion = function (contents) {
  return JSON.parse(contents).tracker.package.version;
};

module.exports.writeVersion = function (contents, version) {
  const json = JSON.parse(contents);
  let indent = detectIndent(contents).indent;
  let newline = detectNewline(contents);
  json.tracker.package.version = version;
  return stringifyPackage(json, indent, newline);
};
```

### Why do breaking changes before 1.0.0 not trigger a 1.0.0 release?

Below 1.0.0, the semver specification doesn't give any guarantees about the
meaning of version numbers.

However, with npm there is a community convention,
and implementation-defined behaviour: If your version is between 0.1.0 and
1.0.0, npm treats an update to the _minor_ version as a breaking change - that is
^0.1.0 will match 0.1.2 but not 0.2.0. Rust's cargo package manager also behaves
the same way.

Via conventional-commits, we also follow that convention - breaking
changes below v1.0.0 are treated as a minor version bump, with all other changes being a patch version bump.

Here's an example series of commits to illustrate the behaviour, where only breaking changes will advance the minor version:

```
1017b00 chore: initial commit
9e2ba95 (tag: v0.0.2) chore(release): 0.0.2
ab1826f feat: Some new feature
497bc01 (tag: v0.0.3) chore(release): 0.0.3
f82b518 fix: Some bug fix
b6382bd (tag: v0.0.3) chore(release): 0.0.4
3598012 fix!: Example breaking change
1a4994a (tag: v0.1.0) chore(release): 0.1.0
```

Although semver makes no guarantee about the meaning of pre-major releases, npm _has_ made a choice about
the meaning. For this reason, `commit-and-tag-version` follows the same convention (along
with other package managers for other ecosystems, like Cargo).

When you are ready to release v1.0.0, add `--release-as 1.0.0` to the options.

### Why do my `refactor`, `chore` etc changes not appear in the changelog?

By default, the conventional commits preset is used. This means that only `fix`, `feat` and anything marked as a breaking change will appear in the changelog.

Conventional commits is meant to make it easy for machines to reason about the user-facing changes,
and the changelog generation makes it easy for humans to consume this information too.
Usually, you wouldn't want non-user facing changes like refactor in the changelog.

## License

ISC
