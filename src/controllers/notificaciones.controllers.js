import PushSubscription from "../models/PushSubscription.js";
import conectarDB from "../database/db.js";
import {
  endpointPermitido,
  clavesPushValidas,
} from "../services/push.service.js";
export const registrarSuscripcion = async (req, res) => {
  try {
    await conectarDB();

    const { endpoint, keys } = req.body;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({
        mensaje: "Suscripción inválida",
      });
    }

    if (
      typeof endpoint !== "string" ||
      typeof keys.p256dh !== "string" ||
      typeof keys.auth !== "string"
    ) {
      return res.status(400).json({
        mensaje: "Formato de suscripción inválido",
      });
    }

    if (!endpointPermitido(endpoint)) {
      return res.status(400).json({
        mensaje: "Destino Push no permitido",
      });
    }

    if (!endpointPermitido(endpoint)) {
  return res.status(400).json({
    mensaje: "Destino Push no permitido",
  });
}

if (!clavesPushValidas(keys)) {
  return res.status(400).json({
    mensaje: "Claves Push inválidas",
  });
}

    await PushSubscription.findOneAndUpdate(
      {
        endpoint,
        usuario: req.usuario.id,
      },
      {
        $set: {
          keys: {
            p256dh: keys.p256dh,
            auth: keys.auth,
          },
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      mensaje: "Suscripción registrada correctamente",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        mensaje: "La suscripción pertenece a otra cuenta",
      });
    }

    console.error("Error al registrar suscripción:", error.message);

    res.status(500).json({
      mensaje: "Error al registrar la suscripción",
    });
  }
};

export const eliminarSuscripcion = async (req, res) => {
  try {
    await conectarDB();

    const { endpoint } = req.body;

    if (!endpoint || typeof endpoint !== "string") {
      return res.status(400).json({
        mensaje: "Endpoint inválido",
      });
    }

    await PushSubscription.deleteOne({
      endpoint,
      usuario: req.usuario.id,
    });

    res.status(200).json({
      mensaje: "Suscripción eliminada correctamente",
    });
  } catch (error) {
    console.error("Error al eliminar suscripción:", error.message);

    res.status(500).json({
      mensaje: "Error al eliminar la suscripción",
    });
  }
};