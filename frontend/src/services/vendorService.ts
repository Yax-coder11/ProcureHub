import apiClient from '../api/apiClient';
import { Vendor, VendorStatus, VendorActivityLog, VendorCategory } from '../types/vendor';

export const DEFAULT_CATEGORIES: VendorCategory[] = [
  { id: 'cat-1', name: 'IT & Hardware', description: 'Computers, servers, and networking hardware', isActive: true },
  { id: 'cat-2', name: 'Office Supplies', description: 'Stationery, furniture, and kitchen supplies', isActive: true },
  { id: 'cat-3', name: 'Logistics & Shipping', description: 'Courier, trucking, and delivery services', isActive: true },
  { id: 'cat-4', name: 'Raw Materials', description: 'Raw metals, plastic polymers, chemicals', isActive: true },
  { id: 'cat-5', name: 'Consulting & Legal', description: 'Professional consulting and legal advisors', isActive: true },
];

function mapBackendToVendor(item: any): Vendor {
  const categoryName = typeof item.category_name === 'string' && item.category_name 
    ? item.category_name 
    : (typeof item.category === 'object' && item.category?.name ? item.category.name : (typeof item.category === 'string' ? item.category : 'IT & Hardware'));

  return {
    id: item.id ? String(item.id) : (item.vendor_code || ''),
    vendorName: item.company_name || '',
    businessName: item.company_name || '',
    category: categoryName,
    gstNumber: item.gst_number || '',
    contactPerson: item.contact_person || '',
    phone: item.phone || '',
    email: item.email || '',
    address: item.address || '',
    city: item.city || '',
    state: item.state || '',
    pincode: item.pincode || '',
    status: (item.status === 'archived' ? 'inactive' : item.status) as VendorStatus || 'active',
    registrationDate: item.created_at ? item.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
    notes: item.description || '',
  };
}

function mapVendorToBackend(data: Partial<Vendor>) {
  return {
    company_name: data.vendorName || data.businessName || '',
    contact_person: data.contactPerson || '',
    email: data.email || '',
    phone: data.phone || '',
    gst_number: data.gstNumber || '',
    category: data.category || 'IT & Hardware',
    address: data.address || '',
    city: data.city || '',
    state: data.state || '',
    pincode: data.pincode || '',
    country: 'India',
    description: data.notes || '',
    status: data.status || 'active',
  };
}

export const vendorService = {
  getVendors: async (params: {
    search?: string;
    category?: string;
    status?: string;
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const { search, category, status, page = 1, pageSize = 10, sortBy = 'registrationDate', sortOrder = 'desc' } = params;

    const queryParams: Record<string, any> = {
      page,
      page_size: pageSize,
    };

    if (search) queryParams.search = search;
    if (status && status !== 'all') queryParams.status = status;
    if (category && category !== 'all') queryParams.category = category;

    let ordering = sortOrder === 'desc' ? '-created_at' : 'created_at';
    if (sortBy === 'vendorName') ordering = sortOrder === 'desc' ? '-company_name' : 'company_name';
    if (sortBy === 'id' || sortBy === 'vendorCode') ordering = sortOrder === 'desc' ? '-vendor_code' : 'vendor_code';
    queryParams.ordering = ordering;

    const res = await apiClient.get('/vendors/', { params: queryParams });
    const data = res.data;

    const rawList = data.results || (Array.isArray(data) ? data : []);
    const results = rawList.map(mapBackendToVendor);
    const count = data.count !== undefined ? data.count : results.length;
    const pages = data.pages || Math.max(1, Math.ceil(count / pageSize));

    return {
      results,
      count,
      page,
      pageSize,
      pages,
    };
  },

  getVendorById: async (id: string): Promise<Vendor | null> => {
    try {
      const res = await apiClient.get(`/vendors/${id}/`);
      return mapBackendToVendor(res.data);
    } catch (err) {
      console.error(`Failed to fetch vendor ${id}`, err);
      return null;
    }
  },

  createVendor: async (data: Omit<Vendor, 'id' | 'registrationDate'>, _performedBy?: string): Promise<Vendor> => {
    const payload = mapVendorToBackend(data);
    const res = await apiClient.post('/vendors/', payload);
    return mapBackendToVendor(res.data);
  },

  updateVendor: async (id: string, data: Partial<Vendor>, _performedBy?: string): Promise<Vendor> => {
    const payload = mapVendorToBackend(data);
    const res = await apiClient.patch(`/vendors/${id}/`, payload);
    return mapBackendToVendor(res.data);
  },

  deleteVendor: async (id: string, _performedBy?: string): Promise<boolean> => {
    await apiClient.post(`/vendors/${id}/archive/`);
    return true;
  },

  getStats: async () => {
    try {
      const res = await apiClient.get('/vendors/stats/');
      return res.data;
    } catch {
      const res = await apiClient.get('/vendors/', { params: { page_size: 1 } });
      return {
        total: res.data.count || 0,
        active: res.data.count || 0,
        pending: 0,
        inactive: 0,
      };
    }
  },

  getActivityLogs: async (vendorId: string): Promise<VendorActivityLog[]> => {
    try {
      const res = await apiClient.get(`/vendors/${vendorId}/activity/`);
      const logs = res.data || [];
      return logs.map((log: any) => ({
        id: String(log.id),
        vendorId,
        action: log.action || 'update',
        detail: log.detail || '',
        performedBy: log.performed_by_username || 'System',
        createdAt: log.created_at || new Date().toISOString(),
      }));
    } catch {
      return [];
    }
  },

  getCategories: async (): Promise<VendorCategory[]> => {
    try {
      const res = await apiClient.get('/vendors/categories/');
      const items = res.data.results || (Array.isArray(res.data) ? res.data : []);
      if (items.length === 0) return DEFAULT_CATEGORIES;
      return items.map((cat: any) => ({
        id: String(cat.id),
        name: cat.name,
        description: cat.description || '',
        isActive: cat.is_active !== false,
      }));
    } catch {
      return DEFAULT_CATEGORIES;
    }
  },

  exportToCSV: (vendors: Vendor[]): string => {
    const headers = [
      'Vendor ID',
      'Vendor Name',
      'Business Name',
      'Category',
      'GST Number',
      'Contact Person',
      'Phone',
      'Email',
      'Address',
      'City',
      'State',
      'Pincode',
      'Status',
      'Registration Date'
    ];

    const rows = vendors.map((v) => [
      v.id,
      `"${v.vendorName.replace(/"/g, '""')}"`,
      `"${v.businessName.replace(/"/g, '""')}"`,
      v.category,
      v.gstNumber,
      v.contactPerson,
      v.phone,
      v.email,
      `"${v.address.replace(/"/g, '""')}"`,
      v.city,
      v.state,
      v.pincode,
      v.status.toUpperCase(),
      v.registrationDate
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }
};
