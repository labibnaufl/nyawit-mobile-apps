import NetInfo from "@react-native-community/netinfo";

/**
 * Connectivity rule (Planning.md §4.4): only `isConnected === false`
 * blocks sync. `true` or `null` still attempts the request and lets fetch
 * decide, because Android's isInternetReachable can report false positives.
 */
export async function getIsConnected(): Promise<boolean | null> {
  try {
    const state = await NetInfo.fetch();
    return state.isConnected;
  } catch {
    return null;
  }
}

export async function isOffline(): Promise<boolean> {
  return (await getIsConnected()) === false;
}
