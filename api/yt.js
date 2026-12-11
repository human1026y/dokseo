const dec = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (!q) return res.status(400).json({ error: 'no query' });
    const key = process.env.YOUTUBE_KEY;
    if (!key) return res.status(500).json({ error: 'nokey', detail: 'YOUTUBE_KEY 환경변수가 없어요' });
    const api = 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=25&regionCode=KR&relevanceLanguage=ko'
      + '&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(key.trim());
    const r = await fetch(api);
    const d = await r.json();
    if (!r.ok) {
      const reason = (d && d.error && d.error.errors && d.error.errors[0] && d.error.errors[0].reason) || ('youtube ' + r.status);
      return res.status(502).json({ error: reason, detail: (d && d.error && d.error.message) || '' });
    }
    const songs = (d.items || []).filter(function (x) { return x.id && x.id.videoId; }).map(function (x) {
      const sn = x.snippet || {}, th = sn.thumbnails || {};
      const t = th.high || th.medium || th.default || {};
      return {
        vid: x.id.videoId,
        title: dec(sn.title),
        artist: dec(sn.channelTitle).replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim(),
        year: (sn.publishedAt || '').slice(0, 4),
        art: (t.url || '').replace(/^http:\/\//, 'https://'),
        url: 'https://www.youtube.com/watch?v=' + x.id.videoId
      };
    });
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate');
    res.status(200).json({ songs: songs });
  } catch (e) {
    res.status(500).json({ error: 'fail', detail: String((e && e.message) || e) });
  }
};
