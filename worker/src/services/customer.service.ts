import { CustomerRepository } from '../repositories/customer.repository';

export class CustomerService {
  constructor(private readonly customerRepo: CustomerRepository) {}

  async listDirectory(search?: string) {
    const rows = await this.customerRepo.listDirectory(search);
    return rows.map((row) => ({
      id: row.id,
      fullName: row.full_name,
      phone: row.phone,
      totalOrders: Number(row.total_orders ?? 0),
      completedOrders: Number(row.completed_orders ?? 0),
      latestOrderAt: row.latest_order_at,
    }));
  }
}
