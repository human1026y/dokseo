module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (!q) return res.status(400).json({ error: 'no query' });
    const r = await fetch('https://itunes.apple.com/search?media=music&entity=song&country=KR&lang=ko_kr&limit=30&term=' + encodeURIComponent(q));
    if (!r.ok) return res.status(502).json({ error: 'itunes ' + r.status });
    const d = await r.json();
    const songs = (d.results || []).map(function (x) {
      return {
        tid: String(x.trackId || ''),
        title: x.trackName || '',
        artist: x.artistName || '',
        album: x.collectionName || '',
        year: (x.releaseDate || '').slice(0, 4),
        genre: x.primaryGenreName || '',
        art: (x.artworkUrl100 || '').replace('100x100bb', '600x600bb').replace(/^http:\/\//, 'https://'),
        preview: (x.previewUrl || '').replace(/^http:\/\//, 'https://'),
        url: x.trackViewUrl || '',
        ms: x.trackTimeMillis || 0
      };
    });
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate');
    res.status(200).json({ songs: songs });
  } catch (e) {
    res.status(500).json({ error: 'fail', detail: String((e && e.message) || e) });
  }
};
