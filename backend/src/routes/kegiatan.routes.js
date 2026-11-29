const router = require('express').Router();
const kegiatanCtrl = require('../controllers/kegiatan.controller');
const sesiCtrl = require('../controllers/sesi.controller');
const authenticate = require('../middlewares/auth');
const checkRole = require('../middlewares/checkRole');
const validate = require('../middlewares/validate');
const {
  createKegiatanSchema,
  updateKegiatanSchema,
  ajukanKegiatanSchema,
  createSesiSchema,
} = require('../validators/kegiatan.validator');

// List & Detail Kegiatan
router.get('/', authenticate, kegiatanCtrl.getAll);
router.get('/:id', authenticate, kegiatanCtrl.getById);

// Admin / Panitia Create langsung
router.post(
  '/',
  authenticate,
  checkRole('admin', 'panitia'),
  validate(createKegiatanSchema),
  kegiatanCtrl.create
);

// Mahasiswa / Himpunan Ajukan Kegiatan Baru (Status Pending)
router.post(
  '/ajukan',
  authenticate,
  checkRole('mahasiswa', 'panitia', 'admin'),
  validate(ajukanKegiatanSchema),
  kegiatanCtrl.ajukan
);

// Admin Approval (Setujui / Tolak Kegiatan)
router.patch(
  '/:id/approval',
  authenticate,
  checkRole('admin'),
  kegiatanCtrl.approval
);

// Update & Delete
router.put(
  '/:id',
  authenticate,
  checkRole('admin', 'panitia', 'mahasiswa'),
  validate(updateKegiatanSchema),
  kegiatanCtrl.update
);
router.delete(
  '/:id',
  authenticate,
  checkRole('admin', 'panitia', 'mahasiswa'),
  kegiatanCtrl.remove
);

// Sesi kegiatan (nested)
router.get('/:kegiatanId/sesi', authenticate, sesiCtrl.getSesiByKegiatan);
router.post(
  '/:kegiatanId/sesi',
  authenticate,
  checkRole('admin', 'panitia', 'mahasiswa'),
  validate(createSesiSchema),
  sesiCtrl.createSesi
);

module.exports = router;
