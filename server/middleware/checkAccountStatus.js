import ErrorResponse from '../utils/ErrorResponse.js';

export const checkAccountStatus = (req, res, next) => {
  if (!req.user.isActive) {
    return next(new ErrorResponse('Your account has been deactivated', 403));
  }
  next();
};