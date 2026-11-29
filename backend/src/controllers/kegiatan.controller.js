const fs = require('fs');
const { Op } = require('sequelize');
const db = require('../models');
const ApiError = require('../utils/ApiError');
const { success, created, paginated } = require('../utils/response');

/**
 * Cek apakah user adalah pembuat ATAU terdaftar sebagai panitia kegiatan ini
 */
const isUserPanitiaOfKegiatan = async (kegiatanId, userId) => {
  const assigned = await db.PanitiaKegiatan.findOne({
    where: { kegiatan_id: kegiatanId, user_id: userId },
  });
  return !!assigned;
};

/**
 * GET /api/kegiatan
 */
const getAll = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, search, saya, pengajuan_saya } = req.query;
    const offset = (page - 1) * limit;
    const where = {};

    if (status) {
      where.status = status;
    } else if (req.user.role === 'mahasiswa' && !saya && !pengajuan_saya) {
      // Mahasiswa umum di daftar kegiatan publik hanya melihat kegiatan aktif / selesai
      where.status = { [Op.in]: ['aktif', 'selesai'] };
    }

    if (search) {
      where.nama = { [Op.like]: `%${search}%` };
    }

    // 1. Khusus Menu "Pengajuan Kegiatan" Mahasiswa:
    // Murni hanya kegiatan yang diajukan oleh user atau penugasan panitia (tidak mencampur aduk kegiatan yang pernah diabsen)
    if (pengajuan_saya === 'true' || pengajuan_saya === true) {
      const penugasan = await db.PanitiaKegiatan.findAll({
        where: { user_id: req.user.id },
        attributes: ['kegiatan_id'],
      });
      const assignedIds = penugasan.map((p) => p.kegiatan_id);

      where[Op.or] = [
        { created_by: req.user.id },
        { id: { [Op.in]: assignedIds } },
      ];
    }
    // 2. Filter "Kegiatan Saya" (Daftar Kegiatan yang Diikuti / Dikelola)
    else if (saya === 'true' || saya === true) {
      if (req.user.role === 'panitia') {
        // Cari kegiatan yang dibuat oleh panitia ATAU ditugaskan di panitia_kegiatan
        const penugasan = await db.PanitiaKegiatan.findAll({
          where: { user_id: req.user.id },
          attributes: ['kegiatan_id'],
        });
        const assignedIds = penugasan.map((p) => p.kegiatan_id);

        where[Op.or] = [
          { created_by: req.user.id },
          { id: { [Op.in]: assignedIds } },
        ];
      } else if (req.user.role === 'mahasiswa') {
        // Mahasiswa: kegiatan yang pernah diikuti absensinya
        const absensiList = await db.Absensi.findAll({
          where: { user_id: req.user.id },
          attributes: ['kegiatan_id'],
          group: ['kegiatan_id'],
        });
        const kegiatanIds = absensiList.map((a) => a.kegiatan_id);
        where.id = { [Op.in]: kegiatanIds };
      }
    }

    const { count, rows } = await db.Kegiatan.findAndCountAll({
      where,
      include: [
        { model: db.MasterData, as: 'kategori', attributes: ['id', 'nama'] },
        { model: db.User, as: 'pembuat', attributes: ['id', 'nama', 'nim'] },
        {
          model: db.PanitiaKegiatan,
          as: 'panitia_list',
          include: [{ model: db.User, as: 'user', attributes: ['id', 'nama', 'nim', 'prodi'] }],
        },
      ],
      order: [['tanggal_mulai', 'DESC']],
      limit: parseInt(limit, 10),
      offset,
      distinct: true,
    });

    return paginated(res, { data: rows, page, limit, totalItems: count });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/kegiatan/:id
 */
const getById = async (req, res, next) => {
  try {
    const isPanitiaAssigned = req.user
      ? await isUserPanitiaOfKegiatan(req.params.id, req.user.id)
      : false;

    const isPrivileged =
      req.user &&
      (req.user.role === 'admin' ||
        req.user.role === 'panitia' ||
        isPanitiaAssigned);

    const sesiAttributes = ['id', 'nama_sesi', 'tanggal', 'jam_mulai', 'jam_selesai', 'is_open'];
    if (isPrivileged) {
      sesiAttributes.push('qr_token');
    }

    const kegiatan = await db.Kegiatan.findByPk(req.params.id, {
      include: [
        { model: db.MasterData, as: 'kategori', attributes: ['id', 'nama'] },
        { model: db.User, as: 'pembuat', attributes: ['id', 'nama', 'nim'] },
        {
          model: db.SesiKegiatan,
          as: 'sesi',
          attributes: sesiAttributes,
        },
        {
          model: db.PanitiaKegiatan,
          as: 'panitia_list',
          include: [{ model: db.User, as: 'user', attributes: ['id', 'nama', 'nim', 'prodi'] }],
        },
      ],
    });

    if (!kegiatan) throw ApiError.notFound('Kegiatan tidak ditemukan.');

    const kegiatanJson = kegiatan.toJSON();
    // Jika tidak memiliki akses panitia pada kegiatan ini, sembunyikan qr_token
    const hasFullAccess =
      req.user &&
      (req.user.role === 'admin' ||
        kegiatan.created_by === req.user.id ||
        isPanitiaAssigned);

    if (!hasFullAccess && kegiatanJson.sesi) {
      kegiatanJson.sesi = kegiatanJson.sesi.map((s) => {
        const { qr_token, ...safeSesi } = s;
        return safeSesi;
      });
    }

    return success(res, { data: kegiatanJson });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/kegiatan (Admin / Panitia create langsung)
 */
const create = async (req, res, next) => {
  try {
    const status = req.user.role === 'admin' ? (req.body.status || 'aktif') : 'aktif';
    const kegiatan = await db.Kegiatan.create({
      ...req.body,
      status,
      created_by: req.user.id,
    });

    return created(res, {
      message: 'Kegiatan berhasil dibuat.',
      data: kegiatan,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/kegiatan/ajukan (Mahasiswa / Himpunan ajukan event)
 */
const ajukan = async (req, res, next) => {
  try {
    const { panitia_nims = [], ...kegiatanData } = req.body;

    // Status otomatis 'pending' menunggu persetujuan Dekanat / Admin Fakultas
    const kegiatan = await db.Kegiatan.create({
      ...kegiatanData,
      status: 'pending',
      created_by: req.user.id,
    });

    // Otomatis daftarkan pengaju sebagai panitia
    await db.PanitiaKegiatan.create({
      kegiatan_id: kegiatan.id,
      user_id: req.user.id,
      peran: 'Ketua Pelaksana / Pengaju',
    });

    // Daftarkan rekan panitia lainnya jika ada NIM yang dimasukkan
    if (Array.isArray(panitia_nims) && panitia_nims.length > 0) {
      const users = await db.User.findAll({
        where: { nim: { [Op.in]: panitia_nims } },
      });

      for (const u of users) {
        if (u.id !== req.user.id) {
          await db.PanitiaKegiatan.findOrCreate({
            where: { kegiatan_id: kegiatan.id, user_id: u.id },
            defaults: { peran: 'Divisi Presensi' },
          });
        }
      }
    }

    const result = await db.Kegiatan.findByPk(kegiatan.id, {
      include: [
        {
          model: db.PanitiaKegiatan,
          as: 'panitia_list',
          include: [{ model: db.User, as: 'user', attributes: ['id', 'nama', 'nim'] }],
        },
      ],
    });

    return created(res, {
      message: 'Proposal kegiatan berhasil diajukan dan sedang menunggu persetujuan Admin Fakultas.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/kegiatan/:id/approval (Admin approve / reject kegiatan pending)
 */
const approval = async (req, res, next) => {
  try {
    const { status, catatan_admin } = req.body;
    if (!['aktif', 'ditolak'].includes(status)) {
      throw ApiError.badRequest("Status persetujuan harus 'aktif' (Disetujui) atau 'ditolak'.");
    }

    const kegiatan = await db.Kegiatan.findByPk(req.params.id, {
      include: [{ model: db.User, as: 'pembuat' }],
    });
    if (!kegiatan) throw ApiError.notFound('Kegiatan tidak ditemukan.');

    if (kegiatan.status !== 'pending') {
      throw ApiError.badRequest(`Kegiatan sudah berstatus '${kegiatan.status}'.`);
    }

    await kegiatan.update({
      status,
      catatan_admin: catatan_admin || null,
    });

    return success(res, {
      message:
        status === 'aktif'
          ? 'Kegiatan telah disetujui! Hak operasional panitia kini aktif untuk panitia terkait.'
          : 'Pengajuan kegiatan telah ditolak.',
      data: kegiatan,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/kegiatan/:id
 */
const update = async (req, res, next) => {
  try {
    const kegiatan = await db.Kegiatan.findByPk(req.params.id);
    if (!kegiatan) throw ApiError.notFound('Kegiatan tidak ditemukan.');

    const isAssigned = await isUserPanitiaOfKegiatan(kegiatan.id, req.user.id);
    const canEdit =
      req.user.role === 'admin' ||
      (req.user.role === 'panitia' && kegiatan.created_by === req.user.id) ||
      isAssigned;

    if (!canEdit) {
      throw ApiError.forbidden('Anda tidak memiliki izin mengedit kegiatan ini.');
    }

    await kegiatan.update(req.body);
    return success(res, {
      message: 'Kegiatan berhasil diperbarui.',
      data: kegiatan,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/kegiatan/:id
 */
const remove = async (req, res, next) => {
  try {
    const kegiatan = await db.Kegiatan.findByPk(req.params.id);
    if (!kegiatan) throw ApiError.notFound('Kegiatan tidak ditemukan.');

    const canDelete =
      req.user.role === 'admin' ||
      (req.user.role === 'panitia' && kegiatan.created_by === req.user.id) ||
      (req.user.id === kegiatan.created_by && kegiatan.status === 'pending');

    if (!canDelete) {
      throw ApiError.forbidden('Anda tidak memiliki izin menghapus kegiatan ini.');
    }

    // Bersihkan file fisik laporan yang terkait sebelum record terhapus oleh cascade
    const laporanList = await db.Laporan.findAll({
      where: { kegiatan_id: kegiatan.id },
    });

    for (const lap of laporanList) {
      if (lap.filepath && fs.existsSync(lap.filepath)) {
        try {
          fs.unlinkSync(lap.filepath);
        } catch (unlinkErr) {
          console.warn(`Gagal menghapus file laporan fisik: ${lap.filepath}`, unlinkErr.message);
        }
      }
    }

    await kegiatan.destroy();
    return success(res, { message: 'Kegiatan berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAll,
  getById,
  create,
  ajukan,
  approval,
  update,
  remove,
  isUserPanitiaOfKegiatan,
};
