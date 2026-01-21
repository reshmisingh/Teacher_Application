'use strict';
const db = require("../models");
const homework = db.homework;
const { sequelize } = require('../models');
const { QueryTypes } = require('sequelize');


// =========================================
// POST CREATE HOMEWORK
// =========================================
exports.createHomework = async (req, res) => {
  const {
    class_id,
    section_id,
    session_id,
    homework_date,
    submit_date,
    staff_id,
    subject_group_subject_id,
    subject_id,
    description,
    evaluation_date,
    document,
    created_by,
    evaluated_by
  } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (
      !class_id ||
      !section_id ||
      !session_id ||
      !homework_date ||
      !submit_date ||
      !staff_id ||
      !subject_id ||
      !evaluation_date ||
      !created_by ||
      !evaluated_by
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }

    if (new Date(homework_date) > new Date(submit_date)) {
      return res.status(400).json({
        success: false,
        message: "submit_date must be after homework_date"
      });
    }

    // ---------------------------
    // 2. Insert homework
    // ---------------------------
    const sql = `
      INSERT INTO homework
      (
        class_id,
        section_id,
        session_id,
        homework_date,
        submit_date,
        staff_id,
        subject_group_subject_id,
        subject_id,
        description,
        create_date,
        evaluation_date,
        document,
        created_by,
        evaluated_by
      )
      VALUES
      (
        :class_id,
        :section_id,
        :session_id,
        :homework_date,
        :submit_date,
        :staff_id,
        :subject_group_subject_id,
        :subject_id,
        :description,
        CURDATE(),
        :evaluation_date,
        :document,
        :created_by,
        :evaluated_by
      )
    `;

    await sequelize.query(sql, {
      replacements: {
        class_id,
        section_id,
        session_id,
        homework_date,
        submit_date,
        staff_id,
        subject_group_subject_id,
        subject_id,
        description: description || null,
        evaluation_date,
        document: document || "",
        created_by,
        evaluated_by
      }
    });

    return res.status(201).json({
      success: true,
      message: "Homework created successfully"
    });

  } catch (err) {
    console.error("Create homework error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =========================================
// POST HOMEWORK LIST
// =========================================
exports.listHomework = async (req, res) => {
  const {
    session_id,
    class_id,
    section_id,
    subject_id,
    from_date,
    to_date
  } = req.body;

  try {
    // ---------------------------
    // 1. Build WHERE conditions
    // ---------------------------
    let whereClause = '1=1';
    const replacements = {};

    if (session_id) {
      whereClause += ' AND h.session_id = :session_id';
      replacements.session_id = session_id;
    }

    if (class_id) {
      whereClause += ' AND h.class_id = :class_id';
      replacements.class_id = class_id;
    }

    if (section_id) {
      whereClause += ' AND h.section_id = :section_id';
      replacements.section_id = section_id;
    }

    if (subject_id) {
      whereClause += ' AND h.subject_id = :subject_id';
      replacements.subject_id = subject_id;
    }

    if (from_date && to_date) {
      whereClause += ' AND h.homework_date BETWEEN :from_date AND :to_date';
      replacements.from_date = from_date;
      replacements.to_date = to_date;
    }

    // ---------------------------
    // 2. Final SQL
    // ---------------------------
    const sql = `
      SELECT
        h.id,
        h.class_id,
        h.section_id,
        h.session_id,
        h.homework_date,
        h.submit_date,
        h.subject_id,
        h.description,
        h.document,
        h.evaluation_date,
        h.created_by,
        h.evaluated_by
      FROM homework h
      WHERE ${whereClause}
      ORDER BY h.homework_date DESC
    `;

    const homeworkList = await sequelize.query(sql, {
      replacements,
      type: QueryTypes.SELECT
    });

    return res.status(200).json({
      success: true,
      message: 'Homework list fetched successfully',
      data: homeworkList
    });

  } catch (err) {
    console.error('Homework list error:', err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =========================================
// POST UPDATE HOMEWORK
// =========================================
exports.updateHomework = async (req, res) => {
  const {
    homework_id,
    homework_date,
    submit_date,
    subject_id,
    subject_group_subject_id,
    description,
    evaluation_date,
    document,
    evaluated_by
  } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!homework_id) {
      return res.status(400).json({
        success: false,
        message: "homework_id is required"
      });
    }

    if (homework_date && submit_date) {
      if (new Date(homework_date) > new Date(submit_date)) {
        return res.status(400).json({
          success: false,
          message: "submit_date must be after homework_date"
        });
      }
    }

    // ---------------------------
    // 2. Check homework exists
    // ---------------------------
    const [existing] = await sequelize.query(`
      SELECT id
      FROM homework
      WHERE id = :homework_id
      LIMIT 1
    `, {
      replacements: { homework_id },
      type: QueryTypes.SELECT
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Homework not found"
      });
    }

    // ---------------------------
    // 3. Build dynamic UPDATE
    // ---------------------------
    let updateFields = [];
    const replacements = { homework_id };

    if (homework_date) {
      updateFields.push("homework_date = :homework_date");
      replacements.homework_date = homework_date;
    }

    if (submit_date) {
      updateFields.push("submit_date = :submit_date");
      replacements.submit_date = submit_date;
    }

    if (subject_id) {
      updateFields.push("subject_id = :subject_id");
      replacements.subject_id = subject_id;
    }

    if (subject_group_subject_id !== undefined) {
      updateFields.push("subject_group_subject_id = :subject_group_subject_id");
      replacements.subject_group_subject_id = subject_group_subject_id;
    }

    if (description !== undefined) {
      updateFields.push("description = :description");
      replacements.description = description;
    }

    if (evaluation_date) {
      updateFields.push("evaluation_date = :evaluation_date");
      replacements.evaluation_date = evaluation_date;
    }

    if (document !== undefined) {
      updateFields.push("document = :document");
      replacements.document = document;
    }

    if (evaluated_by) {
      updateFields.push("evaluated_by = :evaluated_by");
      replacements.evaluated_by = evaluated_by;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No fields provided to update"
      });
    }

    // ---------------------------
    // 4. Execute UPDATE
    // ---------------------------
    const updateSql = `
      UPDATE homework
      SET ${updateFields.join(', ')}
      WHERE id = :homework_id
    `;

    await sequelize.query(updateSql, { replacements });

    return res.status(200).json({
      success: true,
      message: "Homework updated successfully"
    });

  } catch (err) {
    console.error("Update homework error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =========================================
// POST DELETE HOMEWORK (HARD DELETE)
// =========================================
exports.deleteHomework = async (req, res) => {
  const { homework_id } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!homework_id) {
      return res.status(400).json({
        success: false,
        message: "homework_id is required"
      });
    }

    // ---------------------------
    // 2. Check homework exists
    // ---------------------------
    const [existing] = await sequelize.query(`
      SELECT id
      FROM homework
      WHERE id = :homework_id
      LIMIT 1
    `, {
      replacements: { homework_id },
      type: QueryTypes.SELECT
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Homework not found"
      });
    }

    // ---------------------------
    // 3. HARD DELETE
    // ---------------------------
    await sequelize.query(`
      DELETE FROM homework
      WHERE id = :homework_id
    `, {
      replacements: { homework_id }
    });

    return res.status(200).json({
      success: true,
      message: "Homework deleted permanently"
    });

  } catch (err) {
    console.error("Hard delete homework error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


// =========================================
// POST HOMEWORK EVALUATION
// =========================================
exports.evaluateHomework = async (req, res) => {
  const {
    homework_id,
    student_id,
    student_session_id,
    status
  } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!homework_id || !student_id || !status) {
      return res.status(400).json({
        success: false,
        message: "homework_id, student_id and status are required"
      });
    }

    // ---------------------------
    // 2. Check homework exists
    // ---------------------------
    const [homework] = await sequelize.query(`
      SELECT id
      FROM homework
      WHERE id = :homework_id
      LIMIT 1
    `, {
      replacements: { homework_id },
      type: QueryTypes.SELECT
    });

    if (!homework) {
      return res.status(404).json({
        success: false,
        message: "Homework not found"
      });
    }

    // ---------------------------
    // 3. Check existing evaluation
    // ---------------------------
    const [existing] = await sequelize.query(`
      SELECT id
      FROM homework_evaluation
      WHERE homework_id = :homework_id
        AND student_id = :student_id
      LIMIT 1
    `, {
      replacements: { homework_id, student_id },
      type: QueryTypes.SELECT
    });

    // ---------------------------
    // 4. UPDATE or INSERT
    // ---------------------------
    if (existing) {
      // UPDATE
      await sequelize.query(`
        UPDATE homework_evaluation
        SET status = :status,
            date = CURDATE(),
            student_session_id = :student_session_id
        WHERE id = :id
      `, {
        replacements: {
          id: existing.id,
          status,
          student_session_id: student_session_id || null
        }
      });

      return res.status(200).json({
        success: true,
        message: "Homework evaluation updated successfully"
      });
    }

    // INSERT
    await sequelize.query(`
      INSERT INTO homework_evaluation
      (
        homework_id,
        student_id,
        student_session_id,
        date,
        status
      )
      VALUES
      (
        :homework_id,
        :student_id,
        :student_session_id,
        CURDATE(),
        :status
      )
    `, {
      replacements: {
        homework_id,
        student_id,
        student_session_id: student_session_id || null,
        status
      }
    });

    return res.status(201).json({
      success: true,
      message: "Homework evaluated successfully"
    });

  } catch (err) {
    console.error("Homework evaluation error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};





