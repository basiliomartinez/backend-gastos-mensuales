import * as webpush from "web-push";
import PushSubscription from "../models/PushSubscription.js";
import { ECDH } from "node:crypto";

const configurarWebPush = () => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new Error("Falta configurar las variables VAPID");
  }

  webpush.setVapidDetails(
    subject,
    publicKey,
    privateKey
  );
};

export const endpointPermitido = (endpoint) => {
  try {
    const url = new URL(endpoint);

    return (
      url.origin === "https://fcm.googleapis.com" &&
      url.pathname.startsWith("/fcm/send/") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
};

export const clavesPushValidas = (keys) => {
  try {
    if (
      typeof keys?.p256dh !== "string" ||
      typeof keys?.auth !== "string"
    ) {
      return false;
    }

    const formato = /^[A-Za-z0-9_-]+$/;

    if (
      !formato.test(keys.p256dh) ||
      !formato.test(keys.auth)
    ) {
      return false;
    }

    const publicKey = Buffer.from(keys.p256dh, "base64url");
    const auth = Buffer.from(keys.auth, "base64url");

    if (
      publicKey.length !== 65 ||
      publicKey[0] !== 4 ||
      auth.length !== 16
    ) {
      return false;
    }

    ECDH.convertKey(publicKey, "prime256v1");

    return true;
  } catch {
    return false;
  }
};

export const enviarNotificacion = async (suscripcion, datos) => {
  configurarWebPush();

  if (!endpointPermitido(suscripcion.endpoint)) {
    throw new Error("Destino Push no permitido");
  }

  try {
    await webpush.sendNotification(
      {
        endpoint: suscripcion.endpoint,
        keys: {
          p256dh: suscripcion.keys.p256dh,
          auth: suscripcion.keys.auth,
        },
      },
      JSON.stringify(datos),
      {
        TTL: 3600,
      }
    );

    return true;
  } catch (error) {
    if (error.statusCode === 404 || error.statusCode === 410) {
      await PushSubscription.deleteOne({
        _id: suscripcion._id,
      });

      return false;
    }

    throw error;
  }
};