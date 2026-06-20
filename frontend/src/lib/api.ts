import axios from 'axios';
import type { Ticket, PredictRequest, PredictResponse, AnalyticsSummary } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const client = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Health
  getHealth: async () => {
    const { data } = await client.get('/health');
    return data;
  },

  // Tickets
  getTickets: async (params: { page?: number; page_size?: number; status?: string; priority?: string } = {}) => {
    const { data } = await client.get('/api/v1/tickets', { params });
    return data as {
      tickets: Ticket[];
      total: number;
      page: number;
      page_size: number;
      total_pages: number;
    };
  },

  getTicket: async (ticketId: string) => {
    const { data } = await client.get(`/api/v1/tickets/${ticketId}`);
    return data as Ticket;
  },

  createTicket: async (ticket: {
    ticket_text: string;
    priority: string;
    customer_type: string;
    category?: string | null;
    customer_email?: string;
  }) => {
    const { data } = await client.post('/api/v1/tickets', ticket);
    return data as Ticket;
  },

  updateTicket: async (
    ticketId: string,
    updates: {
      status?: string;
      assigned_team?: string;
      category?: string;
      resolution_hours?: number;
    }
  ) => {
    const { data } = await client.patch(`/api/v1/tickets/${ticketId}`, updates);
    return data as Ticket;
  },

  // Predictions
  predict: async (payload: PredictRequest) => {
    const { data } = await client.post('/api/v1/predict', payload);
    return data as PredictResponse;
  },

  // Analytics
  getSummary: async () => {
    const { data } = await client.get('/api/v1/analytics/summary');
    return data as AnalyticsSummary;
  },

  getTeamPerformance: async () => {
    const { data } = await client.get('/api/v1/analytics/team-performance');
    return data as any[];
  },

  getCategoryStats: async () => {
    const { data } = await client.get('/api/v1/analytics/category-stats');
    return data as any[];
  },

  getVolumeTrend: async (days: number = 30) => {
    const { data } = await client.get(`/api/v1/analytics/volume-trend?days=${days}`);
    return data as any[];
  },

  getPriorityDistribution: async () => {
    const { data } = await client.get('/api/v1/analytics/priority-distribution');
    return data as any[];
  },

  getHourlyVolume: async () => {
    const { data } = await client.get('/api/v1/analytics/hourly-volume');
    return data as any[];
  },
};
