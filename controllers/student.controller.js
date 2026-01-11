const db = require("../models");
const Student = db.Student;
const { sequelize } = require('../models'); // Adjust path if needed
const { QueryTypes } = require('sequelize');  // <-- REQUIRED FOR RAW QUERIES

exports.studentDetails = async (req, res) => {
  const { classId, sectionId, keyword } = req.body;

  try {
    const replacements = {};
    let whereClause = "1=1";

    if (classId) {
      whereClause += " AND c.id = :classId";
      replacements.classId = classId;
    }

    if (sectionId) {
      whereClause += " AND s.id = :sectionId";
      replacements.sectionId = sectionId;
    }

    if (keyword) {
      whereClause += " AND st.firstname LIKE :keyword";
      replacements.keyword = `%${keyword}%`;
    }

    const query = `
      SELECT 
        st.*,
        c.class AS class_name,
        s.section AS section_name,
        ct.category as categoryName
      FROM students st
      JOIN student_session ss ON ss.student_id = st.id
      JOIN classes c ON ss.class_id = c.id
      JOIN sections s ON ss.section_id = s.id
      JOIN categories ct ON st.category_id = ct.id
      WHERE ${whereClause}
    `;

    const students = await sequelize.query(query, {
      replacements,
      type: sequelize.QueryTypes.SELECT
    });

    res.status(200).send({ statusCode: 200, data: students });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
};


exports.findOne = async (req, res) => {
   try {
    const student = await Student.findByPk(req.user.id); // ID from decoded token
    if (!student) return res.status(404).json({statusCode: 404, message: "User not found" });
    res.status(200).json({statusCode: 200,data:student});
  } catch (err) {
    res.status(500).json({statusCode: 500, message: err.message });
  }
};

exports.getAllClasses = async (req, res) => {
  try {
    const [results] = await sequelize.query("SELECT * FROM classes ORDER BY id ASC");
    res.status(200).send({
      statusCode: 200,
      data: results
    });
  } catch (err) {
    res.status(500).send({
      statusCode: 500,
      message: err.message
    });
  }
};

//get all sections data
exports.getAllsection = async (req, res) => {
  try {
    const [results] = await sequelize.query("SELECT * FROM sections ORDER BY id ASC");
    res.status(200).send({
      statusCode: 200,
      data: results
    });
  } catch (err) {
    res.status(500).send({
      statusCode: 500,
      message: err.message
    });
  }
};

exports.delete = async (req, res) => {
  try {
    await Student.destroy({ where: { id: req.params.id } });
    res.send({ message: "student deleted" });
  } catch (err) {
    res.status(500).send({ message: err.message });
  }
};

// =========================================
// POST method: STUDENT ATTENDANCE BY DATE 
// =========================================
exports.getAttendance = async (req, res) => {
  const { studentId, sessionId, fromDate, toDate, month, year } = req.body;

  try {
    // ---------------------------
    // 1. Validate required inputs
    // ---------------------------
    if (!studentId || !sessionId) {
      return res.status(400).json({
        success: false,
        message: "studentId and sessionId are required"
      });
    }

    // ---------------------------------------
    // 2. Build dynamic WHERE conditions
    // ---------------------------------------
    let dateCondition = "";
    const replacements = {
      studentId: Number(studentId),
      sessionId: sessionId
    };

    // Monthly filter
    if (month && year) {
      dateCondition = `
        AND MONTH(sa.date) = :month
        AND YEAR(sa.date) = :year
      `;
      replacements.month = Number(month);
      replacements.year = Number(year);
    }

    // Date range filter
    else if (fromDate && toDate) {
      dateCondition = `
        AND sa.date BETWEEN :fromDate AND :toDate
      `;
      replacements.fromDate = fromDate;
      replacements.toDate = toDate;
    }

    // ---------------------------------------
    // 3. Final SQL (JOIN is mandatory)
    // ---------------------------------------
    const sql = `
      SELECT 
        sa.*,
        at.type AS attendanceText,
        ss.student_id,
        ss.session_id,
        ss.class_id,
        ss.section_id
      FROM student_attendences sa
      INNER JOIN student_session ss
        ON ss.id = sa.student_session_id
      LEFT JOIN attendence_type at
        ON at.id = sa.attendence_type_id
      WHERE ss.student_id = :studentId
        AND ss.session_id = :sessionId
        ${dateCondition}
      ORDER BY sa.date DESC
    `;

    const attendance = await sequelize.query(sql, {
      replacements,
      type: sequelize.QueryTypes.SELECT
    });

    return res.status(200).json({
      success: true,
      message: "Student attendance fetched successfully",
      data: attendance
    });

  } catch (err) {
    console.error("Attendance API error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =========================================
// POST MARK STUDENT ATTENDANCE (FINAL)
// =========================================
exports.markAttendance = async (req, res) => {
  const {
    student_id,
    session_id,
    date,
    attendence_type_id,
    remark
  } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!student_id || !session_id || !date || !attendence_type_id) {
      return res.status(400).json({
        success: false,
        message: "student_id, session_id, date and attendence_type_id are required"
      });
    }

    // ---------------------------
    // 2. Resolve student_session_id
    // ---------------------------
    const sessionSql = `
      SELECT id
      FROM student_session
      WHERE student_id = :student_id
        AND session_id = :session_id
      LIMIT 1
    `;

    const [studentSession] = await sequelize.query(sessionSql, {
      replacements: { student_id, session_id },
      type: sequelize.QueryTypes.SELECT
    });

    if (!studentSession) {
      return res.status(404).json({
        success: false,
        message: "Student session not found"
      });
    }

    const student_session_id = studentSession.id;

    // ---------------------------
    // 3. Check existing attendance
    // ---------------------------
    const checkSql = `
      SELECT id
      FROM student_attendences
      WHERE student_session_id = :student_session_id
        AND date = :date
      LIMIT 1
    `;

    const [existing] = await sequelize.query(checkSql, {
      replacements: { student_session_id, date },
      type: sequelize.QueryTypes.SELECT
    });

    // ---------------------------
    // 4. Update or Insert
    // ---------------------------
    if (existing) {
      // UPDATE
      const updateSql = `
        UPDATE student_attendences
        SET attendence_type_id = :attendence_type_id,
            remark = :remark,
            updated_at = NOW()
        WHERE id = :id
      `;

      await sequelize.query(updateSql, {
        replacements: {
          id: existing.id,
          attendence_type_id,
          remark: remark || ""
        }
      });

      return res.status(200).json({
        success: true,
        message: "Attendance updated successfully"
      });
    }

    // INSERT
    const insertSql = `
      INSERT INTO student_attendences
      (student_session_id, date, attendence_type_id, remark, created_at)
      VALUES
      (:student_session_id, :date, :attendence_type_id, :remark, NOW())
    `;

    await sequelize.query(insertSql, {
      replacements: {
        student_session_id,
        date,
        attendence_type_id,
        remark: remark || ""
      }
    });

    return res.status(201).json({
      success: true,
      message: "Attendance marked successfully"
    });

  } catch (err) {
    console.error("Mark attendance error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =========================================
// POST BULK ATTENDANCE (CLASS-WISE)
// =========================================
exports.markBulkAttendance = async (req, res) => {
  const {
    session_id,
    class_id,
    section_id,
    date,
    attendance
  } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!session_id || !class_id || !section_id || !date || !Array.isArray(attendance)) {
      return res.status(400).json({
        success: false,
        message: "session_id, class_id, section_id, date and attendance array are required"
      });
    }

    if (attendance.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Attendance list cannot be empty"
      });
    }

    // ---------------------------
    // 2. Get student_session map
    // ---------------------------
    const studentIds = attendance.map(a => a.student_id);

    const sessionSql = `
      SELECT id, student_id
      FROM student_session
      WHERE session_id = :session_id
        AND class_id = :class_id
        AND section_id = :section_id
        AND student_id IN (:studentIds)
    `;

    const studentSessions = await sequelize.query(sessionSql, {
      replacements: {
        session_id,
        class_id,
        section_id,
        studentIds
      },
      type: sequelize.QueryTypes.SELECT
    });

    if (studentSessions.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No student sessions found"
      });
    }

    // Create map: student_id → student_session_id
    const sessionMap = {};
    studentSessions.forEach(row => {
      sessionMap[row.student_id] = row.id;
    });

    // ---------------------------
    // 3. Loop & UPSERT attendance
    // ---------------------------
    for (const row of attendance) {
      const student_session_id = sessionMap[row.student_id];

      if (!student_session_id) continue; // skip invalid students

      // Check existing
      const [existing] = await sequelize.query(`
        SELECT id
        FROM student_attendences
        WHERE student_session_id = :student_session_id
          AND date = :date
        LIMIT 1
      `, {
        replacements: { student_session_id, date },
        type: sequelize.QueryTypes.SELECT
      });

      if (existing) {
        // UPDATE
        await sequelize.query(`
          UPDATE student_attendences
          SET attendence_type_id = :attendence_type_id,
              remark = :remark,
              updated_at = NOW()
          WHERE id = :id
        `, {
          replacements: {
            id: existing.id,
            attendence_type_id: row.attendence_type_id,
            remark: row.remark || ""
          }
        });
      } else {
        // INSERT
        await sequelize.query(`
          INSERT INTO student_attendences
          (student_session_id, date, attendence_type_id, remark, created_at)
          VALUES
          (:student_session_id, :date, :attendence_type_id, :remark, NOW())
        `, {
          replacements: {
            student_session_id,
            date,
            attendence_type_id: row.attendence_type_id,
            remark: row.remark || ""
          }
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Bulk attendance marked successfully"
    });

  } catch (err) {
    console.error("Bulk attendance error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// =========================================
// POST REQUEST STUDENT LEAVE
// =========================================
exports.requestLeave = async (req, res) => {
  const {
    student_session_id,
    from_date,
    to_date,
    reason,
    docs,
    request_type
  } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!student_session_id || !from_date || !to_date || !reason) {
      return res.status(400).json({
        success: false,
        message: "student_session_id, from_date, to_date and reason are required"
      });
    }

    if (new Date(from_date) > new Date(to_date)) {
      return res.status(400).json({
        success: false,
        message: "from_date cannot be greater than to_date"
      });
    }

    // ---------------------------
    // 2. Prevent overlapping leave
    // ---------------------------
    const [existing] = await sequelize.query(`
      SELECT id
      FROM student_applyleave
      WHERE student_session_id = :student_session_id
        AND status = 0
        AND (
          from_date BETWEEN :from_date AND :to_date
          OR to_date BETWEEN :from_date AND :to_date
          OR :from_date BETWEEN from_date AND to_date
        )
      LIMIT 1
    `, {
      replacements: { student_session_id, from_date, to_date },
      type: sequelize.QueryTypes.SELECT
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Leave already applied for the selected date range"
      });
    }

    // ---------------------------
    // 3. Insert leave request
    // ---------------------------
    await sequelize.query(`
      INSERT INTO student_applyleave
      (
        student_session_id,
        from_date,
        to_date,
        apply_date,
        status,
        docs,
        reason,
        approve_by,
        request_type
      )
      VALUES
      (
        :student_session_id,
        :from_date,
        :to_date,
        CURDATE(),
        0,
        :docs,
        :reason,
        0,
        :request_type
      )
    `, {
      replacements: {
        student_session_id,
        from_date,
        to_date,
        docs: docs || "",
        reason,
        request_type: request_type ?? 0
      }
    });

    return res.status(201).json({
      success: true,
      message: "Leave request submitted successfully"
    });

  } catch (err) {
    console.error("Request leave error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


// =========================================
// POST APPROVE / REJECT STUDENT LEAVE
// =========================================
exports.approveLeave = async (req, res) => {
  const { leave_id, status, approve_by } = req.body;

  try {
    // ---------------------------
    // 1. Validation
    // ---------------------------
    if (!leave_id || !status || !approve_by) {
      return res.status(400).json({
        success: false,
        message: "leave_id, status and approve_by are required"
      });
    }

    if (![1, 2].includes(Number(status))) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value"
      });
    }

    // ---------------------------
    // 2. Fetch leave request
    // ---------------------------
    const [leave] = await sequelize.query(`
      SELECT *
      FROM student_applyleave
      WHERE id = :leave_id
      LIMIT 1
    `, {
      replacements: { leave_id },
      type: sequelize.QueryTypes.SELECT
    });

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found"
      });
    }

    if (leave.status !== 0) {
      return res.status(400).json({
        success: false,
        message: "Leave request already processed"
      });
    }

    // ---------------------------
    // 3. Update leave status
    // ---------------------------
    await sequelize.query(`
      UPDATE student_applyleave
      SET status = :status,
          approve_by = :approve_by
      WHERE id = :leave_id
    `, {
      replacements: { status, approve_by, leave_id }
    });

    // ---------------------------
    // 4. If APPROVED → mark attendance
    // ---------------------------
    if (Number(status) === 1) {
      const LEAVE_TYPE_ID = 3; // adjust if needed

      await sequelize.query(`
        INSERT INTO student_attendences
        (student_session_id, date, attendence_type_id, remark, created_at)
        SELECT
          :student_session_id,
          DATE_ADD(:from_date, INTERVAL seq DAY),
          :leaveTypeId,
          'Leave Approved',
          NOW()
        FROM (
          SELECT 0 seq UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL
          SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL
          SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL
          SELECT 9 UNION ALL SELECT 10 UNION ALL SELECT 11 UNION ALL
          SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14
        ) days
        WHERE DATE_ADD(:from_date, INTERVAL seq DAY) <= :to_date
        ON DUPLICATE KEY UPDATE
          attendence_type_id = :leaveTypeId,
          remark = 'Leave Approved',
          updated_at = NOW()
      `, {
        replacements: {
          student_session_id: leave.student_session_id,
          from_date: leave.from_date,
          to_date: leave.to_date,
          leaveTypeId: LEAVE_TYPE_ID
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: status == 1
        ? "Leave approved successfully"
        : "Leave rejected successfully"
    });

  } catch (err) {
    console.error("Leave approve error:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};





