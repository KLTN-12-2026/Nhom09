const getOrderUserId = (order) => {
  if (!order?.user) return null;
  if (typeof order.user === 'object' && order.user._id) {
    return order.user._id.toString();
  }
  return order.user.toString();
};

export const emitOrderCreated = (io, order) => {
  if (!io || !order) return;
  const userId = getOrderUserId(order);
  const emitter = userId ? io.to('admin').to(`user:${userId}`) : io.to('admin');
  emitter.emit('newOrder', order);
};

export const emitOrderUpdated = (io, order) => {
  if (!io || !order) return;
  const userId = getOrderUserId(order);
  const emitter = userId ? io.to('admin').to(`user:${userId}`) : io.to('admin');
  emitter.emit('orderUpdated', order);
};

export const emitAdminNotification = (io, eventName, payload) => {
  if (!io) return;
  io.to('admin').emit(eventName, payload);
};
