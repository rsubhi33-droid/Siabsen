'use strict';
const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class Kegiatan extends Model {
    static associate(models) {
      Kegiatan.belongsTo(models.User, { foreignKey: 'created_by', as: 'pembuat' });
      Kegiatan.belongsTo(models.MasterData, { foreignKey: 'kategori_id', as: 'kategori' });
      Kegiatan.hasMany(models.SesiKegiatan, { foreignKey: 'kegiatan_id', as: 'sesi' });
      Kegiatan.hasMany(models.Absensi, { foreignKey: 'kegiatan_id', as: 'absensi' });
      Kegiatan.hasMany(models.PanitiaKegiatan, { foreignKey: 'kegiatan_id', as: 'panitia_list' });
    }
  }

  Kegiatan.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      nama: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      ormawa: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      berkas_izin: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      kategori_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'master_data', key: 'id' },
      },
      tanggal_mulai: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      tanggal_selesai: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      lokasi: {
        type: DataTypes.STRING(200),
        allowNull: true,
      },
      kuota: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('pending', 'draft', 'aktif', 'selesai', 'batal', 'ditolak'),
        defaultValue: 'draft',
      },
      catatan_admin: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      created_by: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
    },
    {
      sequelize,
      tableName: 'kegiatan',
      underscored: true,
      timestamps: true,
    }
  );

  return Kegiatan;
};
