const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateId(req, res, next) {
  if (!UUID_RE.test(req.params.id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  next();
}

function requireFields(...fields) {
  return (req, res, next) => {
    for (const f of fields) {
      const val = req.body[f];
      if (val === undefined || val === null || val === '') {
        return res.status(400).json({ error: `${f} is required` });
      }
    }
    next();
  };
}

module.exports = { validateId, requireFields };
