const express = require("express");
const router = express.Router();
const homework = require("../controllers/homework.controller.js");
const authMiddleware = require('../middleware/auth.middleware');

console.log('Homework route file loaded');

// Create homework
router.post('/homework-create', authMiddleware, homework.createHomework);
router.post('/homework-list', authMiddleware, homework.listHomework);
router.post('/homework-update', authMiddleware, homework.updateHomework);
router.post('/homework-delete', authMiddleware, homework.deleteHomework);
router.post('/homework-evaluate', authMiddleware, homework.evaluateHomework);

module.exports = router;
