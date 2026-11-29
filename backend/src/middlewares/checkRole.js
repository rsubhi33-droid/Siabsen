const ApiError = require('../utils/ApiError');

/**
 * Middleware: Cek role pengguna atau izin penugasan event panitia.
 * @param  {...string} allowedRoles - 'admin', 'panitia', 'dosen', 'mahasiswa'
 */
const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    // Role langsung cocok
    if (allowedRoles.includes(req.user.role)) {
      return next();
    }

    // Jika yang diizinkan memuat 'panitia', dan user memiliki hak panitia event yang disetujui
    if (allowedRoles.includes('panitia') && req.user.has_panitia_access) {
      return next();
    }

    return next(ApiError.forbidden(`Role '${req.user.role}' tidak memiliki akses ke resource ini.`));
  };
};

module.exports = checkRole;
