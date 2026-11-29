const { z } = require('zod');

const kegiatanBaseSchema = z.object({
  nama: z.string().min(3, 'Nama kegiatan minimal 3 karakter').max(200),
  deskripsi: z.string().max(2000).optional().nullable(),
  ormawa: z.string().max(100).optional().nullable(),
  berkas_izin: z.string().max(255).optional().nullable(),
  kategori_id: z.number().int().positive().optional().nullable(),
  tanggal_mulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  tanggal_selesai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  lokasi: z.string().max(200).optional().nullable(),
  kuota: z.number().int().positive().optional().nullable(),
  status: z.enum(['pending', 'draft', 'aktif', 'selesai', 'batal', 'ditolak']).optional(),
  catatan_admin: z.string().max(2000).optional().nullable(),
});

const createKegiatanSchema = kegiatanBaseSchema.refine((data) => {
  if (data.tanggal_mulai && data.tanggal_selesai) {
    return data.tanggal_selesai >= data.tanggal_mulai;
  }
  return true;
}, {
  message: 'Tanggal selesai harus sama atau setelah tanggal mulai',
  path: ['tanggal_selesai'],
});

const updateKegiatanSchema = kegiatanBaseSchema.partial().refine((data) => {
  if (data.tanggal_mulai && data.tanggal_selesai) {
    return data.tanggal_selesai >= data.tanggal_mulai;
  }
  return true;
}, {
  message: 'Tanggal selesai harus sama atau setelah tanggal mulai',
  path: ['tanggal_selesai'],
});

const ajukanKegiatanSchema = z.object({
  nama: z.string().min(3, 'Nama kegiatan minimal 3 karakter').max(200),
  deskripsi: z.string().max(2000).optional().nullable(),
  ormawa: z.string().min(2, 'Nama Himpunan / Ormawa minimal 2 karakter').max(100),
  kategori_id: z.number().int().positive().optional().nullable(),
  tanggal_mulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  tanggal_selesai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  lokasi: z.string().min(2, 'Lokasi kegiatan wajib diisi').max(200),
  kuota: z.number().int().positive().optional().nullable(),
  panitia_nims: z.array(z.string()).optional(),
}).refine((data) => {
  if (data.tanggal_mulai && data.tanggal_selesai) {
    return data.tanggal_selesai >= data.tanggal_mulai;
  }
  return true;
}, {
  message: 'Tanggal selesai harus sama atau setelah tanggal mulai',
  path: ['tanggal_selesai'],
});

const createSesiSchema = z.object({
  nama_sesi: z.string().min(3, 'Nama sesi minimal 3 karakter').max(150),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal: YYYY-MM-DD'),
  jam_mulai: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam: HH:mm'),
  jam_selesai: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format jam: HH:mm'),
}).refine((data) => {
  if (data.jam_mulai && data.jam_selesai) {
    return data.jam_selesai > data.jam_mulai;
  }
  return true;
}, {
  message: 'Jam selesai harus setelah jam mulai',
  path: ['jam_selesai'],
});

module.exports = {
  createKegiatanSchema,
  updateKegiatanSchema,
  ajukanKegiatanSchema,
  createSesiSchema,
};
