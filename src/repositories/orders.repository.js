import Order from "../models/Order.js";
import { getSkip } from "../utils/pagination.js";

// El Repository es el UNICO lugar que conoce Mongoose y MongoDB.

// Proyección: campos que NO queremos traer (__v es un campo interno de Mongoose)
const HIDDEN_FIELDS = "-__v";

class OrdersRepository {
  // Nombre real de la colección en MongoDB
  get collectionName() {
    return Order.collection.name;
  }

  // Devuelve UNA PÁGINA de pedidos (los más nuevos primero) y el total.
  // Si se indica `status`, solo cuenta y trae los de ese estado.
  async getPage({ status, page, limit }) {
    const filter = {};
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      Order.find(filter)
        .select(HIDDEN_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip(getSkip({ page, limit }))
        .limit(limit)
        .lean(),
      Order.countDocuments(filter)
    ]);
    return { items, total };
  }

  // Pedidos con alguno de esos estados y que NO estén en `excludedIds`, como máximo `limit`.
  // Solo trae _id y status: se usa para crear entregas de prueba.
  async getByStatuses(statuses, { excludedIds = [], limit }) {
    return await Order.find({ status: { $in: statuses }, _id: { $nin: excludedIds } })
      .select("status")
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean();
  }

  async getById(id) {
    return await Order.findById(id).select(HIDDEN_FIELDS).lean();
  }

  // Crea un pedido. Mongoose lo valida contra el esquema.
  async create(orderData) {
    const createdOrder = await Order.create(orderData);
    return createdOrder.toObject({ versionKey: false });
  }

  // Inserta varios pedidos juntos. Mongoose valida cada uno contra el esquema.
  async createMany(ordersData) {
    const createdOrders = await Order.insertMany(ordersData);
    return createdOrders.map((order) => order.toObject({ versionKey: false }));
  }
}

export default new OrdersRepository();
