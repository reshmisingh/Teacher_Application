const express = require("express");
const router = express.Router();
const student = require("../controllers/student.controller.js");
const authMiddleware = require('../middleware/auth.middleware');


// router.get("/getStaff", staff.findAll);
router.post('/student-detail', authMiddleware, student.studentDetails);
router.get('/getclass', authMiddleware, student.getAllClasses);
router.get('/getsection', authMiddleware, student.getAllsection);
// Attendance by date
router.post('/student-attendance', authMiddleware, student.getAttendance);
router.post('/attendance/mark', authMiddleware, student.markAttendance);
router.post('/attendance/mark-bulk', authMiddleware, student.markBulkAttendance);
router.post('/attendance/leave/request', authMiddleware, student.requestLeave);
router.post('/attendance/leave/approve', authMiddleware, student.approveLeave);

module.exports = router;
