// Decides which operating systems a release is built, signed and published for.
//
// package.json must declare it for the version being released:
//   "version": "1.3.12",
//   "releasePlatforms": { "version": "1.3.12", "platforms": ["mac", "win", "linux"] }
//
// The declaration is only valid for the version it names, so after bumping "version" for the next
// release CI fails until the declaration is updated too. That is deliberate: every release has to
// state its platforms explicitly (e.g. leave "win" out when the Windows build cannot be signed).
//
// Usage (from the repository root):
//   node ci/release-platforms.mjs validate      exit 1 with a message if the declaration is missing/stale/invalid
//   node ci/release-platforms.mjs flags         print the electron-builder flags, e.g. "--mac --linux --arm64 --x64"
//   node ci/release-platforms.mjs has <os>      exit 0 if <os> is released, 1 if not
//   node ci/release-platforms.mjs list          print the released platforms, e.g. "mac linux"
//   node ci/release-platforms.mjs sync-version  set releasePlatforms.version to the current "version"
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const PLATFORM_TO_BUILDER_FLAG = { mac: '--mac', win: '--win', linux: '--linux' }
export const ALL_PLATFORMS = Object.keys(PLATFORM_TO_BUILDER_FLAG)
// Architectures are not selectable per release: every released platform is built for both.
const ARCHITECTURE_FLAGS = ['--arm64', '--x64']

const DECLARATION_EXAMPLE = '"releasePlatforms": { "version": "<version>", "platforms": ["mac", "win", "linux"] }'

// Returns the list of problems with the declaration (empty when it is valid for packageJson.version).
export const validate = packageJson => {
  const declaration = packageJson.releasePlatforms
  if (!declaration || typeof declaration !== 'object' || Array.isArray(declaration)) {
    return [`package.json has no "releasePlatforms" for version ${packageJson.version}. Add: ${DECLARATION_EXAMPLE}`]
  }
  const problems = []
  if (declaration.version !== packageJson.version) {
    problems.push(
      `"releasePlatforms.version" is "${declaration.version}" but package.json "version" is "${packageJson.version}". ` +
      'Update "releasePlatforms" for this release (and re-confirm which platforms it should ship).'
    )
  }
  const { platforms } = declaration
  if (!Array.isArray(platforms) || platforms.length === 0) {
    problems.push(`"releasePlatforms.platforms" must be a non-empty array of: ${ALL_PLATFORMS.join(', ')}`)
  } else {
    const unknown = platforms.filter(platform => !ALL_PLATFORMS.includes(platform))
    if (unknown.length > 0) {
      problems.push(`"releasePlatforms.platforms" has unknown values: ${unknown.join(', ')}. Allowed: ${ALL_PLATFORMS.join(', ')}`)
    }
    if (new Set(platforms).size !== platforms.length) {
      problems.push('"releasePlatforms.platforms" has duplicate values')
    }
  }
  return problems
}

export const getPlatforms = packageJson => {
  const problems = validate(packageJson)
  if (problems.length > 0) {
    throw new Error(problems.join('\n'))
  }
  // Fixed order, regardless of how the declaration is written.
  return ALL_PLATFORMS.filter(platform => packageJson.releasePlatforms.platforms.includes(platform))
}

export const getBuilderFlags = packageJson =>
  [...getPlatforms(packageJson).map(platform => PLATFORM_TO_BUILDER_FLAG[platform]), ...ARCHITECTURE_FLAGS]

const packageJsonPath = resolve(process.cwd(), 'package.json')
const readPackageJson = () => JSON.parse(readFileSync(packageJsonPath, 'utf8'))

// Edits the text instead of re-serializing, so the rest of package.json keeps its formatting.
const syncVersion = () => {
  const packageJson = readPackageJson()
  if (!packageJson.releasePlatforms) {
    throw new Error('package.json has no "releasePlatforms" to sync')
  }
  if (packageJson.releasePlatforms.version === packageJson.version) {
    return
  }
  const declarationVersion = /("releasePlatforms"\s*:\s*\{\s*"version"\s*:\s*")[^"]*(")/
  const source = readFileSync(packageJsonPath, 'utf8')
  if (!declarationVersion.test(source)) {
    throw new Error('could not find "releasePlatforms.version" in package.json (it must be the first key of "releasePlatforms")')
  }
  writeFileSync(packageJsonPath, source.replace(declarationVersion, `$1${packageJson.version}$2`))
}

const run = ([command, argument]) => {
  switch (command) {
    case 'validate': {
      const packageJson = readPackageJson()
      const problems = validate(packageJson)
      if (problems.length > 0) {
        problems.forEach(problem => console.error(`ERROR: ${problem}`))
        return 1
      }
      console.log(`Release ${packageJson.version} ships: ${getPlatforms(packageJson).join(', ')}`)
      return 0
    }
    case 'flags':
      console.log(getBuilderFlags(readPackageJson()).join(' '))
      return 0
    case 'list':
      console.log(getPlatforms(readPackageJson()).join(' '))
      return 0
    case 'has':
      if (!ALL_PLATFORMS.includes(argument)) {
        console.error(`ERROR: unknown platform "${argument}". Allowed: ${ALL_PLATFORMS.join(', ')}`)
        return 2
      }
      return getPlatforms(readPackageJson()).includes(argument) ? 0 : 1
    case 'sync-version':
      syncVersion()
      return 0
    default:
      console.error('Usage: node ci/release-platforms.mjs <validate|flags|list|has <mac|win|linux>|sync-version>')
      return 2
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = run(process.argv.slice(2))
  } catch (error) {
    console.error(`ERROR: ${error.message}`)
    process.exitCode = 2
  }
}
