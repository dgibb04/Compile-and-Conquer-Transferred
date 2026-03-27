export function sessionActivity(req, res, next) {
  if (req.session?.user) {
    const now = Date.now();
    const lastActivity = req.session.lastActivity;
    const started = req.session.startedAt;

    const idleLimit = 30 * 60 * 1000; // 30 mins
    const sessionLimit = 12 * 60 * 60 * 1000; // 12 hours

    // Check idle timeout (only if lastActivity was previously set)
    if (lastActivity && now - lastActivity > idleLimit) {
      return req.session.destroy((err) => {
        res.status(401).json({ error: "Session expired" });
      });
    }

    // Check max session lifetime (only if startedAt was set)
    if (started && now - started > sessionLimit) {
      return req.session.destroy((err) => {
        res.status(401).json({ error: "Session max lifetime exceeded" });
      });
    }

    // Update activity timestamp for next request
    req.session.lastActivity = now;
  }
  next();
}
