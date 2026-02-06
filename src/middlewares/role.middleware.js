module.exports = (...allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.type)) {
      return res.status(403).json({
        status: false,
        message: "Access denied"
      });
    }
    next();
  };
};
