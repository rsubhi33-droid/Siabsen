'use strict';
const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class PanitiaKegiatan extends Model {
    static associate(models) {
      PanitiaKegiatan.belongsTo(models.Kegiatan, { foreignKey: 'kegiatan_id', as: 'kegiatan' });
      PanitiaKegiatan.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }

  PanitiaKegiatan.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      kegiatan_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'kegiatan', key: 'id' },
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      peran: {
        type: DataTypes.STRING(100),
        defaultValue: 'Panitia Presensi',
      },
    },
    {
      sequelize,
      tableName: 'panitia_kegiatan',
      underscored: true,
      timestamps: true,
    }
  );

  return PanitiaKegiatan;
};
