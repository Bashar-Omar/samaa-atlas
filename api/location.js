// Use only the hosting provider's approximate city. Never return the source IP.
module.exports = function location(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  const read = key => req.headers['x-vercel-ip-' + key];
  let name;
  try { name = decodeURIComponent((read('city') || '').replace(/\+/g, ' ')).trim(); } catch { name = ''; }
  const lat = Number(read('latitude')), lon = Number(read('longitude'));
  if (!name || !read('latitude') || !read('longitude') || !(Math.abs(lat)<=90 && Math.abs(lon)<=180))
    return res.status(204).end();
  res.json({name:name.slice(0,60),countryCode:read('country'), latitude:+lat.toFixed(2),longitude:+lon.toFixed(2)});
};
