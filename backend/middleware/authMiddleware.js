const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");

      req.user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, email: true, role: true },
      });

      next();
    } catch (error) {
      res.status(401).json({
        ok: false,
        error: { code: "unauthorized", message: "Not authorized" },
        requestId: "req_" + Date.now()
      });
    }
  } else {
    res.status(401).json({
      ok: false,
      error: { code: "no_token", message: "Not authorized, no token" },
      requestId: "req_" + Date.now()
    });
  }
};

module.exports = { protect };
