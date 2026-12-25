// Video adapter - the one place the site talks to the video service
// src\lib\video\index.ts
//
// No service is connected yet, so this "none" adapter reports that videos aren't available.
// When a service is chosen, add an adapter for it here (upload links, private playback links,
// covers, downloads, deleting, live streams) and nothing else in the site needs to change.
// Each video row in the database records which provider holds it, so switching later is possible.

import "server-only"

export type VideoAdapter = {
  name: string
  isConfigured: boolean
  // A short-lived private link for one video, or null if it can't be played
  getPlaybackUrl(providerAssetId: string): Promise<string | null>
}

const noneAdapter: VideoAdapter = {
  name: "none",
  isConfigured: false,
  async getPlaybackUrl() {
    return null
  },
}

export const video: VideoAdapter = noneAdapter
