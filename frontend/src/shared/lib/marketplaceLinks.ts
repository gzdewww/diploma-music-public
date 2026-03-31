export const getTrackPath = (trackId: string) => {
  return `/tracks/${trackId}`;
};

export const getProducerPath = (producerName: string) => {
  return `/producers?q=${encodeURIComponent(producerName)}`;
};

export const getAlbumPath = (albumName: string) => {
  return `/albums/${encodeURIComponent(albumName)}`;
};

export const getPlaylistPath = (playlistSlug: string) => {
  return `/playlists/${encodeURIComponent(playlistSlug)}`;
};

export const resolvePlaylistTitle = (playlistSlug: string) => {
  return playlistSlug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};
