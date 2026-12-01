const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const oauthController = require('../controllers/oauth.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

// Xác thực truyền thống
router.post('/login', authController.login);
router.post('/register', authController.register);
router.get('/me', verifyToken, authController.getMe);

// OAuth 2.0 / OpenID Connect thực tế (Google, Facebook, Zalo)
router.get('/oauth/config', oauthController.getConfig);
router.get('/oauth/zalo/prepare', oauthController.prepareZaloAuth);
router.post('/oauth/google', oauthController.loginWithGoogle);
router.get('/google/callback', oauthController.handleGoogleServerCallback);
router.post('/oauth/facebook', oauthController.loginWithFacebook);
router.post('/oauth/zalo', oauthController.loginWithZalo);

// Fallback tương thích ngược
router.post('/social-login', authController.socialLogin);

module.exports = router;
