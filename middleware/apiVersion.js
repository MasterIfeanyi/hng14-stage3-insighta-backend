// middleware/apiVersion.js

export const requireApiVersion = (req, res, next) => {
  const apiVersion = req.headers['x-api-version'];

  if (!apiVersion || apiVersion !== '1') {
    return res.status(400).json({
      status: 'error',
      message: 'API version header required'
    });
  }

  next();
};