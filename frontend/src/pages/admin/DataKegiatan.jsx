import { useState, useEffect } from 'react';
import {
  CalendarDays, Plus, Edit, Trash2, Search, CheckCircle2, XCircle,
  FileText, Users, Building, AlertCircle
} from 'lucide-react';
import {
  getKegiatan, createKegiatan, updateKegiatan, deleteKegiatan, approvalKegiatan
} from '../../api/kegiatan';
import { getMasterData, getDashboardStats } from '../../api/masterData';
import toast from 'react-hot-toast';
import { Activity } from 'lucide-react';

const statusBadge = {
  pending: 'badge-warm',
  draft: 'badge-neutral',
  aktif: 'badge-accent',
  selesai: 'badge-primary',
  batal: 'badge-danger',
  ditolak: 'badge-danger',
};

const DataKegiatan = () => {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [catatanAdmin, setCatatanAdmin] = useState('');
  const [editItem, setEditItem] = useState(null);
  const [kategoriList, setKategoriList] = useState([]);
  const [form, setForm] = useState({
    nama: '',
    deskripsi: '',
    ormawa: '',
    kategori_id: '',
    tanggal_mulai: '',
    tanggal_selesai: '',
    lokasi: '',
    kuota: '',
    status: 'draft',
  });

  useEffect(() => {
    fetchData();
    fetchStats();
    fetchKategori();
  }, [page, search, statusFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10, search };
      if (statusFilter) params.status = statusFilter;
      const res = await getKegiatan(params);
      setData(res.data.data);
      setMeta(res.data.meta || {});
    } catch {
      toast.error('Gagal memuat data kegiatan');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await getDashboardStats();
      setStats(res.data.data);
    } catch {}
  };

  const fetchKategori = async () => {
    try {
      const res = await getMasterData({ tipe: 'kategori_kegiatan' });
      setKategoriList(res.data.data);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (payload.tanggal_mulai && payload.tanggal_selesai && payload.tanggal_selesai < payload.tanggal_mulai) {
        toast.error('Tanggal selesai harus sama atau setelah tanggal mulai');
        return;
      }
      if (payload.kategori_id) payload.kategori_id = parseInt(payload.kategori_id);
      if (payload.kuota) payload.kuota = parseInt(payload.kuota);
      if (!payload.kategori_id) delete payload.kategori_id;
      if (!payload.kuota) delete payload.kuota;

      if (editItem) {
        await updateKegiatan(editItem.id, payload);
        toast.success('Kegiatan berhasil diperbarui');
      } else {
        await createKegiatan(payload);
        toast.success('Kegiatan berhasil dibuat');
      }
      setShowModal(false);
      setEditItem(null);
      resetForm();
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan');
    }
  };

  const handleApproval = async (status) => {
    if (!selectedItem) return;
    try {
      await approvalKegiatan(selectedItem.id, {
        status,
        catatan_admin: catatanAdmin,
      });
      toast.success(
        status === 'aktif'
          ? 'Kegiatan disetujui! Hak operasional panitia kini aktif.'
          : 'Pengajuan kegiatan telah ditolak.'
      );
      setShowApprovalModal(false);
      setSelectedItem(null);
      setCatatanAdmin('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses persetujuan');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Yakin hapus kegiatan ini?')) return;
    try {
      await deleteKegiatan(id);
      toast.success('Kegiatan dihapus');
      fetchData();
    } catch {
      toast.error('Gagal menghapus');
    }
  };

  const openEdit = (item) => {
    setEditItem(item);
    setForm({
      nama: item.nama,
      deskripsi: item.deskripsi || '',
      ormawa: item.ormawa || '',
      kategori_id: item.kategori_id || '',
      tanggal_mulai: item.tanggal_mulai,
      tanggal_selesai: item.tanggal_selesai,
      lokasi: item.lokasi || '',
      kuota: item.kuota || '',
      status: item.status,
    });
    setShowModal(true);
  };

  const openApprovalModal = (item) => {
    setSelectedItem(item);
    setCatatanAdmin(item.catatan_admin || '');
    setShowApprovalModal(true);
  };

  const resetForm = () =>
    setForm({
      nama: '',
      deskripsi: '',
      ormawa: '',
      kategori_id: '',
      tanggal_mulai: '',
      tanggal_selesai: '',
      lokasi: '',
      kuota: '',
      status: 'draft',
    });
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  return (
    <div>
      <div className="page-header">
        <h1>Data Kegiatan & Pengajuan Ormawa</h1>
        <p>Kelola kegiatan fakultas dan verifikasi permohonan event dari Himpunan/Mahasiswa</p>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card primary">
            <div className="stat-icon primary"><CalendarDays size={24} /></div>
            <div className="stat-value">{stats.total_kegiatan}</div>
            <div className="stat-label">Total Kegiatan</div>
          </div>
          <div className="stat-card accent">
            <div className="stat-icon accent"><Activity size={24} /></div>
            <div className="stat-value">{stats.kegiatan_aktif}</div>
            <div className="stat-label">Kegiatan Aktif</div>
          </div>
          <div className="stat-card warm">
            <div className="stat-icon warm"><Building size={24} /></div>
            <div className="stat-value">
              {data.filter((d) => d.status === 'pending').length}
            </div>
            <div className="stat-label">Menunggu Persetujuan</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header flex justify-between items-center flex-wrap gap-3">
          <h2 className="card-title">Daftar Kegiatan Kampus</h2>
          <div className="flex gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Search size={16} style={{ color: 'var(--text-secondary)' }} />
              <input
                className="form-input"
                placeholder="Cari nama kegiatan..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                style={{ width: 220 }}
                id="search-kegiatan"
              />
            </div>
            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              style={{ width: 170 }}
            >
              <option value="">Semua Status</option>
              <option value="pending">â³ Menunggu Approval</option>
              <option value="aktif">âœ… Aktif</option>
              <option value="draft">Draft</option>
              <option value="selesai">Selesai</option>
              <option value="ditolak">Ditolak</option>
            </select>
            <button
              className="btn btn-primary"
              onClick={() => {
                resetForm();
                setEditItem(null);
                setShowModal(true);
              }}
              id="btn-tambah-kegiatan"
            >
              <Plus size={18} /> Tambah Kegiatan
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Memuat data...</div>
        ) : data.length === 0 ? (
          <div className="empty-state">Belum ada data kegiatan</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nama Kegiatan</th>
                  <th>Ormawa / Penyelenggara</th>
                  <th>Kategori</th>
                  <th>Tanggal</th>
                  <th>Lokasi</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div>
                        <strong>{item.nama}</strong>
                        {item.pembuat && (
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            Oleh: {item.pembuat.nama} ({item.pembuat.nim || 'Admin'})
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      {item.ormawa ? (
                        <span className="badge badge-primary">{item.ormawa}</span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)' }}>Fakultas / Umum</span>
                      )}
                    </td>
                    <td>{item.kategori?.nama || '-'}</td>
                    <td>{item.tanggal_mulai}</td>
                    <td>{item.lokasi || '-'}</td>
                    <td>
                      <span className={`badge ${statusBadge[item.status] || 'badge-neutral'}`}>
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        {item.status === 'pending' && (
                          <button
                            className="btn btn-sm btn-accent"
                            onClick={() => openApprovalModal(item)}
                            title="Tinjau & Setujui Pengajuan"
                          >
                            <AlertCircle size={15} /> Verifikasi
                          </button>
                        )}
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEdit(item)}
                          title="Edit"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleDelete(item.id)}
                          title="Hapus"
                          style={{ color: 'var(--danger-400)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta.totalPages > 1 && (
          <div className="pagination">
            <button
              className="pagination-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              â€¹
            </button>
            {Array.from({ length: meta.totalPages }, (_, i) => (
              <button
                key={i}
                className={`pagination-btn ${page === i + 1 ? 'active' : ''}`}
                onClick={() => setPage(i + 1)}
              >
                {i + 1}
              </button>
            ))}
            <button
              className="pagination-btn"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              â€º
            </button>
          </div>
        )}
      </div>

      {/* Modal Approval Pengajuan */}
      {showApprovalModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowApprovalModal(false)}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Tinjau Pengajuan Kegiatan Ormawa</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowApprovalModal(false)}>
                âœ•
              </button>
            </div>
            <div style={{ padding: '0 0 16px' }}>
              <div style={{ marginBottom: 16, background: 'var(--bg-secondary)', padding: 16, borderRadius: 8 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>{selectedItem.nama}</h3>
                <p style={{ margin: '0 0 8px', color: 'var(--text-secondary)' }}>
                  {selectedItem.deskripsi || 'Tidak ada deskripsi kegiatan.'}
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
                  <div><strong>Himpunan:</strong> {selectedItem.ormawa || '-'}</div>
                  <div><strong>Pengaju:</strong> {selectedItem.pembuat?.nama} ({selectedItem.pembuat?.nim})</div>
                  <div><strong>Waktu:</strong> {selectedItem.tanggal_mulai} s/d {selectedItem.tanggal_selesai}</div>
                  <div><strong>Lokasi:</strong> {selectedItem.lokasi}</div>
                </div>

                {selectedItem.panitia_list && selectedItem.panitia_list.length > 0 && (
                  <div style={{ marginTop: 12, borderTop: '1px solid var(--border-color)', paddingTop: 8 }}>
                    <strong>Susunan Panitia yang Diajukan:</strong>
                    <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                      {selectedItem.panitia_list.map((p) => (
                        <li key={p.id}>
                          {p.user?.nama} ({p.user?.nim}) - <em>{p.peran}</em>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Catatan Admin Fakultas (Opsional)</label>
                <textarea
                  className="form-input"
                  placeholder="Beri catatan persetujuan atau alasan penolakan jika ditolak..."
                  value={catatanAdmin}
                  onChange={(e) => setCatatanAdmin(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleApproval('ditolak')}
                >
                  <XCircle size={16} /> Tolak Pengajuan
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setShowApprovalModal(false)}
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    className="btn btn-accent"
                    onClick={() => handleApproval('aktif')}
                  >
                    <CheckCircle2 size={16} /> Setujui & Aktifkan Panitia
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Form Tambah / Edit Kegiatan */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Kegiatan' : 'Tambah Kegiatan'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                âœ•
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nama Kegiatan</label>
                <input
                  className="form-input"
                  value={form.nama}
                  onChange={set('nama')}
                  required
                  placeholder="Seminar AI & Cybersecurity..."
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Ormawa / Himpunan Penyelenggara</label>
                  <input
                    className="form-input"
                    value={form.ormawa}
                    onChange={set('ormawa')}
                    placeholder="HIMA Informatika, BEM, dll"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Kategori</label>
                  <select className="form-input" value={form.kategori_id} onChange={set('kategori_id')}>
                    <option value="">-- Pilih --</option>
                    {kategoriList.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi</label>
                <textarea
                  className="form-input"
                  value={form.deskripsi}
                  onChange={set('deskripsi')}
                  placeholder="Deskripsi singkat kegiatan..."
                  rows={2}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tanggal Mulai</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.tanggal_mulai}
                    onChange={set('tanggal_mulai')}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Selesai</label>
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
                  <label className="form-label">Lokasi</label>
                  <input
                    className="form-input"
                    value={form.lokasi}
                    onChange={set('lokasi')}
                    placeholder="Auditorium Kampus..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Kuota Peserta</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.kuota}
                    onChange={set('kuota')}
                    placeholder="300"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={form.status} onChange={set('status')}>
                  <option value="draft">Draft</option>
                  <option value="pending">Pending (Menunggu Persetujuan)</option>
                  <option value="aktif">Aktif</option>
                  <option value="selesai">Selesai</option>
                  <option value="batal">Batal</option>
                  <option value="ditolak">Ditolak</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-primary" id="btn-simpan-kegiatan">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataKegiatan;
