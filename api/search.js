module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    if (!q) return res.status(400).json({ error: 'no query' });
    const key = process.env.KAKAO_REST_KEY;
    if (!key) return res.status(500).json({ error: 'KAKAO_REST_KEY 없음' });
    const r = await fetch('https://dapi.kakao.com/v3/search/book?size=20&query=' + encodeURIComponent(q), {
      headers: { Authorization: 'KakaoAK ' + key.trim() }
    });
    const text = await r.text();
    if (!r.ok) return res.status(502).json({ error: 'kakao ' + r.status, detail: text.slice(0, 200) });
    const data = JSON.parse(text);
    const books = (data.documents || []).map(function (d) {
      const dt = d.datetime || '';
      return {
        title: d.title,
        author: (d.authors || []).join(', '),
        pub: d.publisher,
        date: /^\d{4}-\d{2}/.test(dt) ? dt.slice(0, 4) + '년 ' + Number(dt.slice(5, 7)) + '월' : '',
        cover: (d.thumbnail || '').replace(/^http:\/\//, 'https://'),
        isbn: (d.isbn || '').split(' ').pop()
      };
    });
    res.status(200).json({ books: books });
  } catch (e) {
    res.status(500).json({ error: 'fail', detail: String(e && e.message || e) });
  }
};
