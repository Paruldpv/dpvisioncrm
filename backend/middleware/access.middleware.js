import { ACCESS_KEYS, getEffectiveAccess } from "../constants/access.js";

export const requireAccess = (accessKey) => (req, res, next) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  if (!Object.values(ACCESS_KEYS).includes(accessKey)) {
    return res.status(500).json({ message: "Access rule misconfigured" });
  }

  const effectiveAccess = getEffectiveAccess(user);
  if (!effectiveAccess.has(accessKey)) {
    return res.status(403).json({ message: "Access denied" });
  }

  return next();
};

export const requireAnyAccess = (accessKeys = []) => (req, res, next) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const keys = Array.isArray(accessKeys) ? accessKeys : [accessKeys];
  if (!keys.length) {
    return res.status(500).json({ message: "Access rule misconfigured" });
  }

  for (const key of keys) {
    if (!Object.values(ACCESS_KEYS).includes(key)) {
      return res.status(500).json({ message: "Access rule misconfigured" });
    }
  }

  const effectiveAccess = getEffectiveAccess(user);
  const hasAccess = keys.some((key) => effectiveAccess.has(key));
  if (!hasAccess) {
    return res.status(403).json({ message: "Access denied" });
  }

  return next();
};
