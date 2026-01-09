const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Kimlik doğrulama gerekli' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Bu işlem için yetkiniz yok. Gerekli roller: ${allowedRoles.join(', ')}` 
      });
    }

    next();
  };
};

module.exports = {
  requireRole
};

