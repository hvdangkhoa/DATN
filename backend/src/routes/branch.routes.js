const express = require('express');
const router = express.Router();
const branchController = require('../controllers/branch.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.get('/', branchController.getAllBranches);
router.get('/:id', branchController.getBranchById);
router.post('/', verifyToken, authorizeRoles('ADMIN'), branchController.createBranch);
router.put('/:id', verifyToken, authorizeRoles('ADMIN'), branchController.updateBranch);

module.exports = router;
