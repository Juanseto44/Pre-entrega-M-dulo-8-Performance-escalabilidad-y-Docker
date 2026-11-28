import Delivery from "../models/Delivery.js";
import { getSkip } from "../utils/pagination.js";

// El Repository es el UNICO lugar que conoce Mongoose y MongoDB.

// Proyección: campos que NO queremos traer (__v es un campo interno de Mongoose)
const HIDDEN_FIELDS = "-__v";

class DeliveriesRepository {
  // Nombre real de la colección en MongoDB
  get collectionName() {
    return Delivery.collection.name;
  }

  // Devuelve UNA PÁGINA de entregas (las más nuevas primero) y el total.
  // Si se indica `status`, solo cuenta y trae las de ese estado.
  async getPage({ status, page, limit }) {
    const filter = {};
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      Delivery.find(filter)
        .select(HIDDEN_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip(getSkip({ page, limit }))
        .limit(limit)
        .lean(),
      Delivery.countDocuments(filter)
    ]);
    return { items, total };
  }

  async getById(id) {
    return await Delivery.findById(id).select(HIDDEN_FIELDS).lean();
  }

  // Agrega los metadatos de un comprobante a la entrega y la devuelve actualizada (o null si no existe)
  async addReceipt(id, fileMetadata) {
    return await Delivery.findByIdAndUpdate(
      id,
      { $push: { receipts: fileMetadata } },
      { new: true, runValidators: true }
    )
      .select(HIDDEN_FIELDS)
      .lean();
  }

  // Devuelve los ids (como texto) de los pedidos que ya tienen una entrega
  async getOrderIds() {
    const deliveries = await Delivery.find().select("order").lean();
    return deliveries.map((delivery) => delivery.order.toString());
  }

  // Inserta varias entregas juntas. Mongoose valida cada una contra el esquema.
  async createMany(deliveriesData) {
    const createdDeliveries = await Delivery.insertMany(deliveriesData);
    return createdDeliveries.map((delivery) => delivery.toObject({ versionKey: false }));
  }
}

export default new DeliveriesRepository();
