import * as healthService from "../services/health.service.js";

// El Controller solo llama al Service y responde. Los errores se pasan con next(error).
export const getHealth = (req, res, next) => {
  try {
    res.status(200).json({ status: "success", payload: healthService.getHealth() });
  } catch (error) {
    next(error);
  }
};
