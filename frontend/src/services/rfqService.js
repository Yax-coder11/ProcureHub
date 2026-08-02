import apiClient from '../api/apiClient'

export const rfqService = {
  getAssignedRfqs: async (params = {}) => {
    const response = await apiClient.get('/dashboard/rfqs/', { params })
    return response.data
  },

  getRfqs: async (params = {}) => {
    const response = await apiClient.get('/dashboard/rfqs/', { params })
    return response.data
  },

  getRfqDetail: async (id) => {
    const response = await apiClient.get(`/dashboard/rfqs/${id}/`)
    return response.data
  },

  createRfq: async (data) => {
    const response = await apiClient.post('/dashboard/rfqs/', data)
    return response.data
  },

  updateRfq: async (id, data) => {
    const response = await apiClient.put(`/dashboard/rfqs/${id}/`, data)
    return response.data
  },

  deleteRfq: async (id) => {
    const response = await apiClient.delete(`/dashboard/rfqs/${id}/`)
    return response.data
  },

  getActiveVendors: async () => {
    const response = await apiClient.get('/dashboard/rfqs/active-vendors/')
    return response.data
  }
}
