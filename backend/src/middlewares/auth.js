const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const db = require('../models');

/**
 * Middleware: Verifikasi JWT token dari header Authorization.
 * Dilengkapi pengecekan penugasan event aktif untuk peran panitia sementara.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Token tidak ditemukan. Silakan login.');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await db.User.findByPk(decoded.id);
    if (!user || !user.is_active) {
      throw ApiError.unauthorized('User tidak ditemukan atau nonaktif.');
    }

    const userData = user.toSafeJSON();

    // Cek apakah mahasiswa ini memiliki penugasan event panitia aktif
    const activePanitiaAssignments = await db.PanitiaKegiatan.findAll({
      where: { user_id: user.id },
      include: [
        {
          model: db.Kegiatan,
          as: 'kegiatan',
          where: { status: 'aktif' },
          attributes: ['id', 'nama', 'tanggal_mulai', 'tanggal_selesai'],
        },
      ],
    });

    userData.panitia_events = activePanitiaAssignments.map((a) => a.kegiatan);
    userData.has_panitia_access =
      userData.role === 'admin' ||
      userData.role === 'panitia' ||
      userData.panitia_events.length > 0;

    req.user = userData;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(ApiError.unauthorized('Token tidak valid atau sudah kadaluarsa.'));
    }
    next(err);
  }
};

module.exports = authenticate;
