import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays, Plus, Send, Clock, CheckCircle2, XCircle,
  Building, Users, MapPin, AlertCircle, Eye, PlusCircle, Monitor
} from 'lucide-react';
import { getKegiatan, ajukanKegiatan, deleteKegiatan } from '../../api/kegiatan';
import { getMasterData } from '../../api/masterData';
import toast from 'react-hot-toast';

const statusBadge = {
  pending: 'badge-warm',
  aktif: 'badge-accent',
  selesai: 'badge-primary',
  ditolak: 'badge-danger',
  draft: 'badge-neutral',
};

const statusLabel = {
  pending: 'Menunggu Persetujuan Admin',
  aktif: 'Disetujui / Panitia Aktif',
  selesai: 'Selesai',
  ditolak: 'Ditolak',
  draft: 'Draft',
};

const PengajuanKegiatan = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [kategoriList, setKategoriList] = useState([]);
  const [nimInput, setNimInput] = useState('');
  const [panitiaNims, setPanitiaNims] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    nama: '',
    deskripsi: '',
    ormawa: '',
    kategori_id: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    lokasi: '',
    kuota: '',
  });

  useEffect(() => {
    fetchMyProposals();
    fetchKategori();
  }, []);

  const fetchMyProposals = async () => {
    try {
      setLoading(true);
      // Murni hanya kegiatan yang diajukan oleh user (pengajuan_saya=true)
      const res = await getKegiatan({ pengajuan_saya: true, limit: 50 });
      setData(res.data.data);
    } catch {
      toast.error('Gagal memuat daftar pengajuan kegiatan');
    } finally {
      setLoading(false);
    }
  };

  const fetchKategori = async () => {
    try {
      const res = await getMasterData({ tipe: 'kategori_kegiatan' });
      setKategoriList(res.data.data);
    } catch { }
  };

  const handleAddNim = () => {
    const trimmed = nimInput.trim();
    if (!trimmed) return;
    if (panitiaNims.includes(trimmed)) {
      toast.error('NIM sudah ditambahkan');
      return;
    }
    setPanitiaNims([...panitiaNims, trimmed]);
    setNimInput('');
  };

  const handleRemoveNim = (nim) => {
    setPanitiaNims(panitiaNims.filter((n) => n !== nim));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const payload = {
        ...form,
        panitia_nims: panitiaNims,
      };

      if (payload.tanggal_selesai < payload.tanggal_mulai) {
        toast.error('Tanggal selesai harus sama atau setelah tanggal mulai');
        return;
      }
      if (payload.kategori_id) payload.kategori_id = parseInt(payload.kategori_id);
      if (payload.kuota) payload.kuota = parseInt(payload.kuota);
      if (!payload.kategori_id) delete payload.kategori_id;
      if (!payload.kuota) delete payload.kuota;

      await ajukanKegiatan(payload);
      toast.success('Pengajuan kegiatan berhasil dikirim! Menunggu verifikasi admin.');
      setShowModal(false);
      resetForm();
      fetchMyProposals();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mengajukan kegiatan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatal = async (id) => {
    if (!confirm('Yakin batalkan permohonan kegiatan ini?')) return;
    try {
      await deleteKegiatan(id);
      toast.success('Permohonan kegiatan dibatalkan');
      fetchMyProposals();
    } catch {
      toast.error('Gagal membatalkan permohonan');
    }
  };

  const resetForm = () => {
    setForm({
      nama: '',
      deskripsi: '',
      ormawa: '',
      kategori_id: '',
      tanggal_mulai: '',
      tanggal_selesai: '',
      lokasi: '',
      kuota: '',
    });
    setPanitiaNims([]);
    setNimInput('');
  };

  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  return (
    <div>
      <div className="page-header flex justify-between items-center flex-wrap gap-3" style={{ flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1>Pengajuan Kegiatan & Panitia Ormawa</h1>
          <p>Ajukan permohonan presensi untuk kegiatan himpunan, seminar, atau event kampus</p>
        </div>
        <div className="page-header-actions">
          <button
            className="btn btn-primary w-full"
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
          >
            <Plus size={18} /> Ajukan Kegiatan Baru
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24, borderLeft: '4px solid var(--primary-500)' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <AlertCircle size={24} style={{ color: 'var(--primary-400)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Bagaimana alur pengajuan panitia kegiatan?</h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              1. Isi formulir kegiatan beserta susunan NIM mahasiswa yang bertugas sebagai divisi presensi.<br />
              2. Administrator Fakultas akan memverifikasi permohonan Anda.<br />
              3. Setelah disetujui (<strong>Approved</strong>), menu <strong>Operasional Panitia (Buat Sesi, Dynamic QR & Live Monitoring)</strong> akan otomatis aktif di akun Anda dan rekanan panitia untuk event tersebut!
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Riwayat Pengajuan Kegiatan Anda</h2>
        </div>

        {loading ? (
          <div className="loading-state">Memuat riwayat pengajuan...</div>
        ) : data.length === 0 ? (
          <div className="empty-state">
            <CalendarDays size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p>Anda belum memiliki pengajuan kegiatan ormawa.</p>
            <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
              Ajukan Sekarang
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Kegiatan</th>
                  <th>Ormawa / Penyelenggara</th>
                  <th>Tanggal Pelaksanaan</th>
                  <th>Lokasi</th>
                  <th>Status Persetujuan</th>
                  <th>Catatan Admin</th>
                  <th>Aksi Operasional</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.nama}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {item.kategori?.nama || 'Umum'}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-primary">{item.ormawa || 'Mahasiswa'}</span>
                    </td>
                    <td>
                      {item.tanggal_mulai} s/d {item.tanggal_selesai}
                    </td>
                    <td>{item.lokasi || '-'}</td>
                    <td>
                      <span className={`badge ${statusBadge[item.status] || 'badge-neutral'}`}>
                        {statusLabel[item.status] || item.status}
                      </span>
                    </td>
                    <td>
                      {item.catatan_admin ? (
                        <span style={{ fontSize: 13, color: item.status === 'ditolak' ? 'var(--danger-400)' : 'var(--text-primary)' }}>
                          {item.catatan_admin}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>-</span>
                      )}
                    </td>
                    <td>
                      {item.status === 'pending' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleBatal(item.id)}
                          style={{ color: 'var(--danger-400)' }}
                          title="Batalkan Pengajuan"
                        >
                          Batalkan
                        </button>
                      )}
                      {item.status === 'aktif' && (
                        <div className="flex gap-2">
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => navigate('/panitia/buat-sesi')}
                            title="Buat Sesi Kegiatan"
                          >
                            <PlusCircle size={14} /> Buat Sesi
                          </button>
                          <button
                            className="btn btn-accent btn-sm"
                            onClick={() => navigate('/panitia/monitoring')}
                            title="Live Monitoring"
                          >
                            <Monitor size={14} /> Monitoring
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ajukan Kegiatan */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 650 }}>
            <div className="modal-header">
              <h2 className="modal-title">Formulir Pengajuan Kegiatan Ormawa</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nama Kegiatan / Event *</label>
                <input
                  className="form-input"
                  placeholder="Contoh: Seminar Nasional AI & Cyber Security 2026"
                  value={form.nama}
                  onChange={set('nama')}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Himpunan / Ormawa Penyelenggara *</label>
                  <input
                    className="form-input"
                    placeholder="Contoh: HIMA Informatika, UKM Robotik, dll"
                    value={form.ormawa}
                    onChange={set('ormawa')}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Kategori Kegiatan</label>
                  <select className="form-input" value={form.kategori_id} onChange={set('kategori_id')}>
                    <option value="">-- Pilih Kategori --</option>
                    {kategoriList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Deskripsi & Tujuan Kegiatan</label>
                <textarea
                  className="form-input"
                  placeholder="Tuliskan gambaran ringkas kegiatan..."
                  value={form.deskripsi}
                  onChange={set('deskripsi')}
                  rows={2}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tanggal Mulai *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.tanggal_mulai}
                    onChange={set('tanggal_mulai')}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Selesai *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.tanggal_selesai}
                    onChange={set('tanggal_selesai')}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Lokasi / Ruangan *</label>
                  <input
                    className="form-input"
                    placeholder="Contoh: Auditorium Gedung Siber Lt. 3"
                    value={form.lokasi}
                    onChange={set('lokasi')}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimasi Kuota Peserta</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="300"
                    value={form.kuota}
                    onChange={set('kuota')}
                  />
                </div>
              </div>

              {/* Input Rekan Panitia (NIM) */}
              <div className="form-group" style={{ background: 'var(--bg-secondary)', padding: 12, borderRadius: 8 }}>
                <label className="form-label" style={{ marginBottom: 4 }}>
                  Tambah Rekan Panitia Presensi (Opsional)
                </label>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 8px' }}>
                  Masukkan NIM rekan mahasiswa yang juga akan memegang kendali Dynamic QR / scan di lapangan.
                </p>
                <div className="flex gap-2">
                  <input
                    className="form-input"
                    placeholder="Masukkan NIM (misal: 2388010044)"
                    value={nimInput}
                    onChange={(e) => setNimInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNim();
                      }
                    }}
                  />
                  <button type="button" className="btn btn-secondary" onClick={handleAddNim}>
                    Tambah NIM
                  </button>
                </div>
                {panitiaNims.length > 0 && (
                  <div className="flex gap-2 flex-wrap" style={{ marginTop: 10 }}>
                    {panitiaNims.map((nim) => (
                      <span key={nim} className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        NIM: {nim}
                        <button
                          type="button"
                          onClick={() => handleRemoveNim(nim)}
                          style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={16} /> {submitting ? 'Mengirim...' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PengajuanKegiatan;
