export function sessionActivity(req, res, next) {
  if (req.session.user) {
    req.session.lastActivity = Date.now();

    const idleLimit = 30 * 60 * 1000; // 30 mins
    const sessionLimit = 12 * 60 * 60 * 1000; // 12 hours
    const started = req.session.startedAt || Date.now();

    if (Date.now() - req.session.lastActivity > idleLimit) {
      req.session.destroy(() => res.status(401).json({ error: "Session expired" }));
      return;
    }

    if (Date.now() - started > sessionLimit) {
      req.session.destroy(() => res.status(401).json({ error: "Session max lifetime exceeded" }));
      return;
    }
  }
  next();
}
