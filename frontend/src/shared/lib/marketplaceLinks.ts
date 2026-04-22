export const getTrackPath = (trackId: string) => {
  return `/tracks/${trackId}`;
};

export const getProducerProfilePath = (producerName: string) => {
  return `/profile/producer/${encodeURIComponent(producerName)}`;
};

export const getProducerPath = (producerName: string) => {
  return getProducerProfilePath(producerName);
};

export const getProducerCatalogPath = (producerName: string) => {
  return `/catalog?q=${encodeURIComponent(producerName)}`;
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
