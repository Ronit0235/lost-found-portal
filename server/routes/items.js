const express = require('express');
const router  = express.Router();
const {
  getItems, getItem, createItem, updateItem,
  updateItemStatus, deleteItem, getMyItems, getMatches,
} = require('../controllers/itemController');
const { protect }              = require('../middleware/auth');
const { upload, compressImage } = require('../middleware/upload');

router.get('/',                   getItems);
router.get('/my',                 protect, getMyItems);
router.get('/:id',                getItem);
router.get('/:id/matches',        protect, getMatches);
router.post('/',                  protect, upload.single('image'), compressImage, createItem);
router.put('/:id',                protect, upload.single('image'), compressImage, updateItem);
router.patch('/:id/status',       protect, updateItemStatus);
router.delete('/:id',             protect, deleteItem);

module.exports = router;
