const header = /^(\w+)(?:\([^)]*\))?(!)?: .+/

// Returns the SemVer bump implied by a Conventional Commit title:
// "major", "minor", "patch", or null if the title doesn't call for a release.
export function bump (title) {
  const match = header.exec(title)
  if (!match) return null
  const [, type, breaking] = match
  if (breaking) return 'major'
  if (type === 'feat') return 'minor'
  if (type === 'fix') return 'patch'
  return null
}
