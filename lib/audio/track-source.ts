import rawTracks from "../../data/tracks.json" with { type: "json" };
import type { SetupSelection, Track } from "../types.ts";

/** Abstraction over track catalog and audio URL resolution so a licensed API can replace local files later. */
export interface TrackSource {
  listTracks(): Track[];
  getTrackById(id: string): Track | undefined;
  resolveAudioUrl(track: Track): string;
}

class LocalTrackSource implements TrackSource {
  private readonly tracks: Track[];

  constructor(tracks: Track[]) {
    this.tracks = tracks;
  }

  listTracks(): Track[] {
    return this.tracks;
  }

  getTrackById(id: string): Track | undefined {
    return this.tracks.find((track) => track.id === id);
  }

  resolveAudioUrl(track: Track): string {
    return track.src;
  }
}

export const trackSource: TrackSource = new LocalTrackSource(
  rawTracks as Track[]
);

/** Pure filter helper shared by the 5-step wizard and Mehfil selection agent. */
export function filterTracks(
  tracks: readonly Track[],
  setup: Partial<SetupSelection>
): Track[] {
  return tracks.filter((track) => {
    if (
      setup.occasion &&
      setup.occasion !== "any" &&
      !track.occasion.includes(setup.occasion)
    ) {
      return false;
    }
    if (
      setup.languages &&
      setup.languages.length > 0 &&
      !setup.languages.includes(track.language)
    ) {
      return false;
    }
    if (
      setup.genres &&
      setup.genres.length > 0 &&
      !setup.genres.includes(track.genre)
    ) {
      return false;
    }
    if (
      setup.mood &&
      setup.mood !== "any" &&
      !track.mood.includes(setup.mood)
    ) {
      return false;
    }
    return true;
  });
}
