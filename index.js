const header = /^(\w+)(?:\([^)]*\))?(!)?: .+/
const breakingFooter = /^BREAKING[ -]CHANGE: /m

// Returns the SemVer bump implied by a Conventional Commit message:
// "major", "minor", "patch", or null if the message doesn't call for a release.
// Accepts a PR title or a full commit message with a body and footers.
export function bump (message) {
  const match = header.exec(message)
  if (!match) return null
  const [, rawType, breaking] = match
  const type = rawType.toLowerCase()
  if (breaking || breakingFooter.test(message)) return 'major'
  if (type === 'feat') return 'minor'
  if (type === 'fix') return 'patch'
  return null
}
