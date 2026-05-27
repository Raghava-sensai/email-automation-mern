const errorMiddleware = (err, req, res, next) => {
  const statusCode = res.statusCode ? res.statusCode : 500;

  res.status(statusCode).json({
    ok: false,
    error: {
      code: "internal_error",
      message: err.message,
      details: process.env.NODE_ENV === "production" ? null : err.stack,
    },
    requestId: "req_" + Date.now()
  });
};

module.exports = { errorMiddleware };
