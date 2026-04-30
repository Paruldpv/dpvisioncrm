export const requireRole = (...allowedRoles) => {
  const allowedSet = new Set(allowedRoles.flat());
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role || !allowedSet.has(role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    return next();
  };
};
