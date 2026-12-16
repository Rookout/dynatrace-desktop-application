Before merging the PR, please bump up the version in `package.json`.

## Release installers

Every release must state which operating systems it ships installers for. In `package.json`, set `releasePlatforms` for the **same version** you just bumped to:

```json
"version": "1.3.12",
"releasePlatforms": { "version": "1.3.12", "platforms": ["mac", "win", "linux"] }
```

- Remove an OS from `platforms` to skip it for this release (for example, drop `"win"` when the Windows installer cannot be signed). That OS is not built, signed or published, and its users stay on their latest earlier version without an update prompt.
- `mac` covers both Intel and Apple Silicon, `linux` covers both x64 and arm64.
- CI fails if `releasePlatforms` is missing or its `version` does not match `version`, so it has to be set again on every release.
