const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { pagination } = require('../middleware/pagination');
const controller = require('../controllers/products');

const productValidation = [
  body('name').notEmpty().withMessage('name is required').trim(),
  body('sku').notEmpty().withMessage('sku is required').trim(),
  body('price').isFloat({ min: 0 }).withMessage('price must be a non-negative number'),
  body('category').notEmpty().withMessage('category is required').trim(),
  body('description').optional().trim(),
  body('stock').optional().isInt({ min: 0 }).withMessage('stock must be a non-negative integer'),
  body('imageUrl').optional().isURL().withMessage('imageUrl must be a valid URL'),
];

router.get('/', pagination, controller.list);
router.get('/:id', controller.getById);
router.post('/', productValidation, controller.create);
router.put('/:id', productValidation, controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
