/**
 * Sandbox mode descriptor.
 * Uses the same simulation engine with user-selected world, profile, seed,
 * or optional mission track for local developer rule experimentation.
 */
export function getSandboxConfig({
  worldId = 'desert',
  profile = 'enhanced',
  seed = 'sandbox-01',
  missionId = null
} = {}) {
  return {
    mode: 'sandbox',
    worldId,
    profile,
    seed,
    missionId
  };
}
