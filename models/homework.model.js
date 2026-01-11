module.exports = (sequelize, DataTypes) => {
  const Homework = sequelize.define('Homework', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    class_id: DataTypes.INTEGER,
    section_id: DataTypes.INTEGER,
    session_id: DataTypes.INTEGER,
    homework_date: DataTypes.DATEONLY,
    submit_date: DataTypes.DATEONLY,
    staff_id: DataTypes.INTEGER,
    subject_group_subject_id: DataTypes.INTEGER,
    subject_id: DataTypes.INTEGER,
    description: DataTypes.TEXT,
    create_date: DataTypes.DATEONLY,
    evaluation_date: DataTypes.DATEONLY,
    document: DataTypes.STRING,
    created_by: DataTypes.INTEGER,
    evaluated_by: DataTypes.INTEGER
  }, {
    tableName: 'homework',
    timestamps: false
  });

  return Homework;
};
