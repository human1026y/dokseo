async function itunes(term, country) {
  const u = 'https://itunes.apple.com/search?media=music&entity=song&limit=30&country=' + country + '&term=' + encodeURIComponent(term);
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (dokseo-pli)', 'Accept': 'application/json' } });
  if (!r.ok) throw new Error('itunes ' + r.status);
  const text = await r.text();
  const d = JSON.parse(text);
  return d.results || [];
}
module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (!q) return res.status(400).json({ error: 'no query' });
    let from = 'KR';
    let results = await itunes(q, 'KR');
    if (!results.length) { from = 'US'; results = await itunes(q, 'US'); }
    const songs = results.filter(function (x) { return x.trackName; }).map(function (x) {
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
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.status(200).json({ store: from, count: songs.length, songs: songs });
  } catch (e) {
    res.status(500).json({ error: 'fail', detail: String((e && e.message) || e) });
  }
};
