/**
 * middleware/validateMiddleware.js
 * ─────────────────────────────────────────────────────
 * Runs express-validator checks and short-circuits the
 * request with a 422 response if any rule fails.
 *
 * Usage (in a route file):
 *
 *   const { validate } = require('../middleware/validateMiddleware');
 *   const { body } = require('express-validator');
 *
 *   router.post(
 *     '/signup',
 *     [
 *       body('email').isEmail(),
 *       body('password').isLength({ min: 6 }),
 *     ],
 *     validate,          // ← runs the accumulated errors
 *     authController.signup
 *   );
 */

const { validationResult } = require("express-validator");

/**
 * validate
 * Reads the result of all preceding express-validator checks.
 * If any failed, returns 422 with structured field errors.
 * Otherwise calls next() to proceed to the controller.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }

  next();
};

module.exports = { validate };
