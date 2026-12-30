import type {
  AdminCreateOrderInput,
  CustomerCreateOrderInput,
  Order,
  OrderStatus,
} from '../types/domain';
import { apiRequest } from './apiClient';

export const orderService = {
  async placeCustomerOrder(input: CustomerCreateOrderInput): Promise<Order> {
    return apiRequest<Order>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async listAdminOrders(): Promise<Order[]> {
    return apiRequest<Order[]>('/api/admin/orders', {
      method: 'GET',
      auth: true,
    });
  },

  async placeAdminOrder(input: AdminCreateOrderInput): Promise<Order> {
    return apiRequest<Order>('/api/admin/orders', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(input),
    });
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    return apiRequest<Order>(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    });
  },
};
